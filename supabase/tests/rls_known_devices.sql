-- Testul pentru dispozitivele cunoscute (#103): triggerul pe auth.sessions și RLS pe known_devices.
--
-- Cum se rulează, după migrația 20261211120000_known_devices:
--   - SQL Editor: lipești tot fișierul → Run → „Success. No rows returned”
--   - CLI: npx supabase db query --remote -f supabase/tests/rls_known_devices.sql
-- O verificare care pică oprește rularea cu mesajul ei. `rollback` de la final anulează tot.
-- pg_net trimite cererile abia după commit, deci testul nu trimite niciun mail.

begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'device-a@test.local'),
  ('00000000-0000-0000-0000-0000000000d2', 'device-b@test.local');

-- 1. Prima logare a lui A: dispozitivul devine cunoscut
insert into auth.sessions (id, user_id, user_agent, created_at) values
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000000d1', 'Firefox pe Windows', now());

do $$
begin
  assert (select count(*) from public.known_devices
          where user_id = '00000000-0000-0000-0000-0000000000d1') = 1,
    'prima logare nu a înregistrat dispozitivul';
end $$;

-- 2. Decizia de trimitere a mailului
do $$
begin
  assert not public.register_device('00000000-0000-0000-0000-0000000000d1', 'Firefox pe Windows'),
    'un dispozitiv cunoscut cere mail';
  assert public.register_device('00000000-0000-0000-0000-0000000000d1', 'KubiDoIt pe Android'),
    'un dispozitiv nou nu cere mail';
  assert not public.register_device('00000000-0000-0000-0000-0000000000d1', 'KubiDoIt pe Android'),
    'a doua logare de pe același dispozitiv cere mail';
  assert not public.register_device('00000000-0000-0000-0000-0000000000d2', 'Chrome pe macOS'),
    'prima logare a unui cont cere mail';
  assert (select count(*) from public.known_devices
          where user_id = '00000000-0000-0000-0000-0000000000d1') = 2,
    'A nu are exact 2 dispozitive';
end $$;

-- 3. O sesiune de pe un dispozitiv cunoscut doar actualizează last_seen_at
update public.known_devices set last_seen_at = now() - interval '1 day'
where user_id = '00000000-0000-0000-0000-0000000000d1';

insert into auth.sessions (id, user_id, user_agent, created_at) values
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000000d1', 'Firefox pe Windows', now());

do $$
begin
  assert (select count(*) from public.known_devices
          where user_id = '00000000-0000-0000-0000-0000000000d1') = 2,
    'o sesiune de pe un dispozitiv cunoscut a adăugat un rând';
  assert (select last_seen_at from public.known_devices
          where user_id = '00000000-0000-0000-0000-0000000000d1'
            and user_agent = 'Firefox pe Windows') > now() - interval '1 minute',
    'last_seen_at nu s-a actualizat';
end $$;

-- 4. Ca A: își vede doar dispozitivele și nu le poate scrie
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  n int;
begin
  assert (select count(*) from public.known_devices) = 2, 'A nu își vede exact cele 2 dispozitive';

  begin
    insert into public.known_devices (user_id, device_hash)
    values ('00000000-0000-0000-0000-0000000000d1', 'x');
    raise exception 'A a scris direct în known_devices';
  exception
    when insufficient_privilege then null;
  end;

  begin
    delete from public.known_devices;
    raise exception 'A a șters direct din known_devices';
  exception
    when insufficient_privilege then null;
  end;

  begin
    perform public.register_device('00000000-0000-0000-0000-0000000000d1', 'Fals');
    raise exception 'A poate apela register_device()';
  exception
    when insufficient_privilege then null;
  end;
end $$;

-- 5. Ca B: nu vede dispozitivele lui A
reset role;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  assert (select count(*) from public.known_devices
          where user_id = '00000000-0000-0000-0000-0000000000d1') = 0,
    'B vede dispozitivele lui A';
  assert (select count(*) from public.known_devices) = 1, 'B nu își vede dispozitivul';
end $$;

-- 6. Ca anon: fără acces
reset role;
set local role anon;

do $$
begin
  perform 1 from public.known_devices;
  raise exception 'anon poate citi known_devices';
exception
  when insufficient_privilege then null;
end $$;

rollback;
