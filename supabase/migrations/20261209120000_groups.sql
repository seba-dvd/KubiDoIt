-- KubiDoIt – migrația 2: grupuri (R8, #40)
--
-- Un utilizator creează un grup și primește un cod de invitație; ceilalți intră cu codul.
-- O activitate cu group_id e vizibilă și modificabilă de toți membrii grupului.
-- Tabelele de grup nu se scriu direct din aplicație: crearea și intrarea trec prin
-- funcțiile create_group() și join_group(), ca regulile să stea într-un singur loc.
-- Detalii: docs/schema-bd.md → „Extensia pentru grupuri”.

-- ---------------------------------------------------------------------------
-- Profiluri: numele afișat al membrilor (auth.users nu e expus prin API)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  email text,
  created_at timestamptz not null default now()
);

-- Profilul se creează singur la înregistrare; numele implicit e partea din email dinaintea @.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    left(coalesce(nullif(btrim(split_part(new.email, '@', 1)), ''), 'Utilizator'), 60),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Conturile care existau înainte de migrație
insert into public.profiles (id, display_name, email)
select
  u.id,
  left(coalesce(nullif(btrim(split_part(u.email, '@', 1)), ''), 'Utilizator'), 60),
  u.email
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Grupuri și membri
-- ---------------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- 10 caractere hexazecimale aleatorii (40 de biți), afișate cu majuscule
  invite_code text not null unique
    default upper(left(replace(gen_random_uuid()::text, '-', ''), 10))
    check (invite_code ~ '^[0-9A-F]{10}$'),
  created_at timestamptz not null default now()
);

create index groups_owner_id_idx on public.groups (owner_id);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  -- spre profiles (nu direct spre auth.users), ca API-ul să poată aduce numele membrilor
  -- într-o singură cerere: select('…, profile:profiles(display_name, email)')
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_id_idx on public.group_members (user_id);

-- Activitate personală (group_id NULL) sau de grup. Dacă grupul e șters, activitățile
-- rămân ale celui care le-a creat, ca activități personale.
alter table public.tasks
  add column group_id uuid references public.groups (id) on delete set null;

create index tasks_group_id_idx on public.tasks (group_id);

-- ---------------------------------------------------------------------------
-- Funcții folosite de politici. SECURITY DEFINER: citesc group_members fără RLS,
-- altfel politica de pe group_members s-ar apela pe ea însăși (recursivitate).
-- ---------------------------------------------------------------------------
create function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group_id and m.user_id = (select auth.uid())
  );
$$;

create function public.is_group_owner(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.groups g
    where g.id = p_group_id and g.owner_id = (select auth.uid())
  );
$$;

-- Adevărat dacă utilizatorul curent și p_user_id sunt împreună în cel puțin un grup.
create function public.shares_group_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
  );
$$;

-- ---------------------------------------------------------------------------
-- RPC: creare grup și intrare cu cod
-- ---------------------------------------------------------------------------
create function public.create_group(p_name text)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_group public.groups;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  insert into public.groups (name, owner_id)
  values (btrim(p_name), v_user)
  returning * into v_group;

  insert into public.group_members (group_id, user_id, role)
  values (v_group.id, v_user, 'owner');

  return v_group;
end;
$$;

-- Intră în grupul cu codul dat și întoarce ID-ul lui. Dacă utilizatorul e deja membru,
-- nu se schimbă nimic. Cod greșit → eroarea „invalid_invite_code” (P0002).
create function public.join_group(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_group_id uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  select g.id into v_group_id
  from public.groups g
  where g.invite_code = upper(btrim(p_invite_code));

  if v_group_id is null then
    raise exception 'invalid_invite_code' using errcode = 'P0002';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, v_user, 'member')
  on conflict (group_id, user_id) do nothing;

  return v_group_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Activități de grup: doar autorul mută o activitate între personal și grupuri;
-- autorul (user_id) nu se schimbă niciodată.
-- pg_trigger_depth() = 1: doar UPDATE-urile venite direct din aplicație. La ștergerea unui
-- grup, `on delete set null` actualizează activitățile din interiorul unui alt trigger
-- (adâncimea 2) și trebuie lăsat să treacă și pentru activitățile altor membri.
-- ---------------------------------------------------------------------------
create function public.tasks_guard_group()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;
    if pg_trigger_depth() = 1
       and new.group_id is distinct from old.group_id
       and old.user_id is distinct from (select auth.uid()) then
      raise exception 'only_author_can_move_task' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger tasks_guard_group
  before update on public.tasks
  for each row execute function public.tasks_guard_group();

-- ---------------------------------------------------------------------------
-- Drepturi
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.groups, public.group_members from anon, authenticated;
grant select on public.profiles, public.groups, public.group_members to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant update (name) on public.groups to authenticated;
grant delete on public.groups, public.group_members to authenticated;

revoke execute on function
  public.handle_new_user(),
  public.is_group_member(uuid),
  public.is_group_owner(uuid),
  public.shares_group_with(uuid),
  public.create_group(text),
  public.join_group(text),
  public.tasks_guard_group()
from public, anon, authenticated;

grant execute on function
  public.is_group_member(uuid),
  public.is_group_owner(uuid),
  public.shares_group_with(uuid),
  public.create_group(text),
  public.join_group(text)
to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

-- Profiluri: propriul profil și profilurile colegilor de grup
create policy "profiles: read own and group mates"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_group_with(id));

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Grupuri: le văd membrii; numele îl schimbă și grupul îl șterge doar proprietarul
create policy "groups: read as member"
  on public.groups for select to authenticated
  using (public.is_group_member(id));

create policy "groups: update as owner"
  on public.groups for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "groups: delete as owner"
  on public.groups for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Membri: îi văd ceilalți membri. Un membru poate ieși singur din grup; proprietarul
-- poate scoate pe oricine în afară de el (ca să plece, șterge grupul).
create policy "group_members: read as member"
  on public.group_members for select to authenticated
  using (public.is_group_member(group_id));

create policy "group_members: leave or remove"
  on public.group_members for delete to authenticated
  using (
    (user_id = (select auth.uid()) and role = 'member')
    or (public.is_group_owner(group_id) and user_id <> (select auth.uid()))
  );

-- Activități: politicile din migrația 1 se înlocuiesc. O activitate e vizibilă dacă e
-- proprie sau dacă e într-un grup al utilizatorului. Pe activitățile de grup se pot pune
-- doar categoriile predefinite: o categorie personală nu e vizibilă celorlalți membri.
drop policy "tasks: read own" on public.tasks;
drop policy "tasks: insert own" on public.tasks;
drop policy "tasks: update own" on public.tasks;
drop policy "tasks: delete own" on public.tasks;

create policy "tasks: read own and group"
  on public.tasks for select to authenticated
  using (
    user_id = (select auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

create policy "tasks: insert own or in own group"
  on public.tasks for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (tasks.group_id is null or public.is_group_member(tasks.group_id))
    and (
      tasks.category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = tasks.category_id
          and (c.user_id is null or (c.user_id = (select auth.uid()) and tasks.group_id is null))
      )
    )
  );

create policy "tasks: update own or group"
  on public.tasks for update to authenticated
  using (
    user_id = (select auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  )
  with check (
    (
      (user_id = (select auth.uid()) and tasks.group_id is null)
      or (tasks.group_id is not null and public.is_group_member(tasks.group_id))
    )
    and (
      tasks.category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = tasks.category_id
          and (c.user_id is null or (c.user_id = (select auth.uid()) and tasks.group_id is null))
      )
    )
  );

create policy "tasks: delete own or group"
  on public.tasks for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

-- Realtime: tasks e deja în publicație; RLS de mai sus decide cine primește evenimentele.
-- group_members NU se adaugă: Realtime nu aplică RLS la DELETE, deci toți abonații ar afla
-- cine iese din ce grup. Lista membrilor se reîncarcă la deschiderea ecranului.
