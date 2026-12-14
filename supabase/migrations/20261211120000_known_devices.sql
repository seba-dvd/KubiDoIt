-- KubiDoIt – migrația 3: email la conectarea de pe un dispozitiv nou (#103)
--
-- Fiecare logare creează un rând în auth.sessions, cu user_agent și ip. Un trigger pe acest
-- tabel ține minte dispozitivele cunoscute ale fiecărui cont (după hash-ul user agent-ului)
-- și, pentru un dispozitiv nou, cere prin pg_net Edge Function-ului `notify-new-device`
-- să trimită mailul. Prima logare a unui cont nu trimite mail.
--
-- Adresa funcției și secretul comun stau în Supabase Vault, nu în repository:
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/notify-new-device', 'notify_new_device_url');
--   select vault.create_secret('<secret aleatoriu>', 'notify_new_device_secret');
-- Fără ele, dispozitivele se înregistrează în continuare, dar nu pleacă niciun mail.

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------------
-- Dispozitivele cunoscute
-- ---------------------------------------------------------------------------
create table public.known_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- sha256 din user agent: un browser sau o aplicație pe un dispozitiv
  device_hash text not null,
  user_agent text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (user_id, device_hash)
);

-- Utilizatorul își vede doar dispozitivele lui și nu le poate scrie: le scrie doar triggerul.
alter table public.known_devices enable row level security;

revoke all on public.known_devices from anon, authenticated;
grant select on public.known_devices to authenticated;

create policy "known_devices: read own"
  on public.known_devices for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Înregistrarea dispozitivului. Întoarce true când trebuie trimis mailul:
-- dispozitiv nou pentru un cont care mai avea cel puțin unul.
-- ---------------------------------------------------------------------------
create function public.register_device(p_user_id uuid, p_user_agent text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := encode(extensions.digest(coalesce(p_user_agent, ''), 'sha256'), 'hex');
  v_had_devices boolean;
  v_new boolean;
begin
  select exists (select 1 from public.known_devices where user_id = p_user_id)
    into v_had_devices;

  insert into public.known_devices (user_id, device_hash, user_agent)
  values (p_user_id, v_hash, left(p_user_agent, 500))
  on conflict (user_id, device_hash) do update set last_seen_at = now()
  returning (xmax = 0) into v_new;  -- xmax = 0: rând nou, nu actualizat

  return v_new and v_had_devices;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggerul pe auth.sessions. O eroare aici nu are voie să blocheze logarea:
-- orice excepție devine un avertisment în log.
-- ---------------------------------------------------------------------------
create function public.handle_new_session()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_email text;
begin
  if not public.register_device(new.user_id, new.user_agent) then
    return new;
  end if;

  select decrypted_secret into v_url
  from vault.decrypted_secrets where name = 'notify_new_device_url';
  select decrypted_secret into v_secret
  from vault.decrypted_secrets where name = 'notify_new_device_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;

  select email into v_email from auth.users where id = new.user_id;
  if v_email is null then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', v_secret
    ),
    body := jsonb_build_object(
      'email', v_email,
      'user_agent', new.user_agent,
      'ip', host(new.ip),
      'signed_in_at', new.created_at
    )
  );
  return new;
exception
  when others then
    raise warning 'handle_new_session: %', sqlerrm;
    return new;
end;
$$;

create trigger on_auth_session_created
  after insert on auth.sessions
  for each row execute function public.handle_new_session();

revoke execute on function public.register_device(uuid, text), public.handle_new_session()
from public, anon, authenticated;

-- Conturile existente: dispozitivele sesiunilor active devin cunoscute, ca prima lor logare
-- după migrație să nu trimită mail pentru un dispozitiv folosit deja.
insert into public.known_devices (user_id, device_hash, user_agent, first_seen_at, last_seen_at)
select
  s.user_id,
  encode(extensions.digest(coalesce(s.user_agent, ''), 'sha256'), 'hex'),
  left(max(s.user_agent), 500),
  min(s.created_at),
  max(coalesce(s.updated_at, s.created_at))
from auth.sessions s
group by s.user_id, encode(extensions.digest(coalesce(s.user_agent, ''), 'sha256'), 'hex')
on conflict (user_id, device_hash) do nothing;
