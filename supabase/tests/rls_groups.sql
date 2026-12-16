-- Testul RLS pentru grupuri (R8, #40): profiles, groups, group_members și activitățile de grup.
--
-- Cum se rulează, după migrația 20261209120000_groups:
--   - SQL Editor: lipești tot fișierul → Run → „Success. No rows returned”
--   - CLI: npx supabase db query --remote -f supabase/tests/rls_groups.sql
-- O verificare care pică oprește rularea cu mesajul ei. `rollback` de la final anulează tot.
-- Testul pentru activitățile personale rămâne supabase/tests/rls_tasks.sql.
--
-- ID-urile grupului și ale activităților trec de la un pas la altul prin set_config('test.*').

begin;

-- 0. Trei useri de test: A creează grupul, B intră cu codul, C rămâne în afară
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'rls-a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'rls-b@test.local'),
  ('00000000-0000-0000-0000-00000000000c', 'rls-c@test.local');

do $$
begin
  assert (select count(*) from public.profiles
          where email in ('rls-a@test.local', 'rls-b@test.local', 'rls-c@test.local')) = 3,
    'profilurile nu s-au creat la înregistrare';
  assert (select display_name from public.profiles
          where id = '00000000-0000-0000-0000-00000000000a') = 'rls-a',
    'numele implicit nu e partea din email dinaintea @';
end $$;

-- A are o categorie personală (folosită la 1d)
insert into public.categories (id, user_id, name)
values ('00000000-0000-0000-0000-0000000000ca', '00000000-0000-0000-0000-00000000000a', 'Categoria lui A');

-- 1. Ca A: creează grupul și activități în el
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  g public.groups;
begin
  g := public.create_group('  Proiect SOPM ');
  perform set_config('test.group_id', g.id::text, true);
  perform set_config('test.invite_code', g.invite_code, true);

  assert g.name = 'Proiect SOPM', 'numele grupului nu e curățat de spații';
  assert g.owner_id = '00000000-0000-0000-0000-00000000000a', 'A nu e proprietarul grupului';
  assert g.invite_code ~ '^[0-9A-F]{10}$', 'codul de invitație nu are formatul așteptat';
  assert (select count(*) from public.groups) = 1, 'A nu își vede grupul';
  assert (select role from public.group_members where group_id = g.id) = 'owner',
    'A nu apare ca owner în group_members';
end $$;

-- 1a. Grupurile și membrii nu se scriu direct, doar prin create_group / join_group
do $$
begin
  insert into public.groups (name, owner_id)
  values ('Direct', '00000000-0000-0000-0000-00000000000a');
  raise exception 'A a creat un grup direct, fără create_group()';
exception
  when insufficient_privilege then null;
end $$;

do $$
begin
  insert into public.group_members (group_id, user_id)
  values (current_setting('test.group_id')::uuid, '00000000-0000-0000-0000-00000000000c');
  raise exception 'A a adăugat un membru direct, fără join_group()';
exception
  when insufficient_privilege then null;
end $$;

-- 1b. Activitate de grup, cu o categorie predefinită (Muncă)
do $$
begin
  insert into public.tasks (id, title, due_at, group_id, category_id) values (
    '00000000-0000-0000-0000-0000000000a1', 'Activitatea grupului', now() + interval '1 day',
    current_setting('test.group_id')::uuid, '00000000-0000-4000-8000-000000000001');
end $$;

-- 1c. Activitate personală a lui A (nu trebuie să o vadă nimeni din grup)
insert into public.tasks (id, title, due_at)
values ('00000000-0000-0000-0000-0000000000a2', 'Personala lui A', now() + interval '1 day');

-- 1d. Pe o activitate de grup nu se poate pune o categorie personală
do $$
begin
  insert into public.tasks (title, due_at, group_id, category_id) values (
    'Cu categoria lui A', now(), current_setting('test.group_id')::uuid,
    '00000000-0000-0000-0000-0000000000ca');
  raise exception 'A a pus o categorie personală pe o activitate de grup';
exception
  when insufficient_privilege then null;
end $$;

-- 2. Ca B, înainte să intre în grup: nu vede nimic
reset role;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  n int;
begin
  assert (select count(*) from public.groups) = 0, 'B vede grupul înainte să intre';
  assert (select count(*) from public.group_members) = 0, 'B vede membrii înainte să intre';
  assert (select count(*) from public.tasks) = 0, 'B vede activitățile lui A înainte să intre';
  assert (select count(*) from public.profiles) = 1, 'B vede alte profiluri decât al lui';

  update public.tasks set title = 'modificat de B';
  get diagnostics n = row_count;
  assert n = 0, 'B a modificat o activitate a grupului fără să fie membru';
end $$;

-- 2a. B nu poate crea o activitate în grupul lui A
do $$
begin
  insert into public.tasks (title, due_at, group_id)
  values ('Intrus', now(), current_setting('test.group_id')::uuid);
  raise exception 'B a creat o activitate într-un grup din care nu face parte';
exception
  when insufficient_privilege then null;
end $$;

-- 2b. Un cod greșit e refuzat
do $$
begin
  perform public.join_group('0000000000');
  raise exception 'join_group a acceptat un cod greșit';
exception
  when no_data_found then null;  -- invalid_invite_code (P0002)
end $$;

-- 3. B intră cu codul (litere mici și spații: codul se normalizează)
do $$
begin
  assert public.join_group(' ' || lower(current_setting('test.invite_code')) || ' ')
    = current_setting('test.group_id')::uuid, 'join_group nu întoarce ID-ul grupului';
  -- a doua oară nu schimbă nimic
  perform public.join_group(current_setting('test.invite_code'));

  assert (select count(*) from public.groups) = 1, 'B nu vede grupul după ce a intrat';
  assert (select count(*) from public.group_members) = 2, 'B nu vede exact 2 membri';
  assert (select role from public.group_members
          where user_id = '00000000-0000-0000-0000-00000000000b') = 'member',
    'B nu are rolul member';
  assert (select count(*) from public.profiles) = 2, 'B nu vede profilul lui A';
  assert (select count(*) from public.tasks) = 1,
    'B nu vede exact activitatea grupului (fără cea personală a lui A)';
  assert (select count(*) from public.categories) = 3, 'B vede categoria personală a lui A';
end $$;

-- 3a. B poate modifica activitatea grupului; autorul rămâne A
do $$
declare
  n int;
begin
  update public.tasks set title = 'Modificat de B', manual_status = 'completed'
  where id = '00000000-0000-0000-0000-0000000000a1';
  get diagnostics n = row_count;
  assert n = 1, 'B nu poate modifica activitatea grupului';

  update public.tasks set user_id = '00000000-0000-0000-0000-00000000000b'
  where id = '00000000-0000-0000-0000-0000000000a1';
  assert (select user_id from public.tasks where id = '00000000-0000-0000-0000-0000000000a1')
    = '00000000-0000-0000-0000-00000000000a', 'B a schimbat autorul activității';
end $$;

-- 3b. B nu poate scoate activitatea lui A din grup
do $$
begin
  update public.tasks set group_id = null where id = '00000000-0000-0000-0000-0000000000a1';
  raise exception 'B a mutat activitatea lui A în afara grupului';
exception
  when insufficient_privilege then null;  -- only_author_can_move_task
end $$;

-- 3c. B nu poate redenumi sau șterge grupul și nu îl poate scoate pe A
do $$
declare
  n int;
begin
  update public.groups set name = 'Furat';
  get diagnostics n = row_count;
  assert n = 0, 'B a redenumit grupul';

  delete from public.groups;
  get diagnostics n = row_count;
  assert n = 0, 'B a șters grupul';

  delete from public.group_members where user_id = '00000000-0000-0000-0000-00000000000a';
  get diagnostics n = row_count;
  assert n = 0, 'B l-a scos pe proprietar din grup';
end $$;

-- 3d. B creează o activitate în grup (folosită la pasul 5)
insert into public.tasks (id, title, due_at, group_id) values (
  '00000000-0000-0000-0000-0000000000b1', 'Activitatea lui B în grup', now(),
  current_setting('test.group_id')::uuid);

-- 4. Ca C: intră și iese singur din grup
reset role;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  n int;
begin
  assert (select count(*) from public.profiles) = 1, 'C vede profilurile altora';

  perform public.join_group(current_setting('test.invite_code'));
  assert (select count(*) from public.tasks) = 2, 'C nu vede cele 2 activități ale grupului';

  delete from public.group_members where user_id = '00000000-0000-0000-0000-00000000000c';
  get diagnostics n = row_count;
  assert n = 1, 'C nu poate ieși din grup';

  assert (select count(*) from public.tasks) = 0, 'C vede activitățile grupului după ce a ieșit';
  assert (select count(*) from public.groups) = 0, 'C vede grupul după ce a ieșit';
  assert (select count(*) from public.profiles) = 1, 'C vede profilurile după ce a ieșit';
end $$;

-- 5. Ca A: îl scoate pe B, nu se poate scoate pe sine, apoi șterge grupul
reset role;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  n int;
begin
  delete from public.group_members where user_id = '00000000-0000-0000-0000-00000000000a';
  get diagnostics n = row_count;
  assert n = 0, 'proprietarul a ieșit din grup (trebuie să șteargă grupul)';

  delete from public.group_members where user_id = '00000000-0000-0000-0000-00000000000b';
  get diagnostics n = row_count;
  assert n = 1, 'proprietarul nu îl poate scoate pe B';

  update public.groups set name = 'Proiect SOPM (final)';
  get diagnostics n = row_count;
  assert n = 1, 'proprietarul nu poate redenumi grupul';

  delete from public.groups;
  get diagnostics n = row_count;
  assert n = 1, 'proprietarul nu poate șterge grupul';

  -- activitățile lui A rămân, ca personale; a lui B nu mai e vizibilă pentru A
  assert (select count(*) from public.tasks) = 2, 'A nu își mai vede activitățile';
  assert (select group_id from public.tasks where id = '00000000-0000-0000-0000-0000000000a1')
    is null, 'activitatea grupului nu a devenit personală după ștergerea grupului';
end $$;

-- 6. Ca B: activitatea creată de el în grup e acum a lui, personală
reset role;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  assert (select count(*) from public.tasks) = 1, 'B nu își vede activitatea după ștergerea grupului';
  assert (select count(*) from public.groups) = 0, 'B vede un grup șters';
end $$;

-- 7. Ca anon: fără acces la tabele și la funcții
reset role;
set local role anon;

do $$
begin
  perform 1 from public.groups;
  raise exception 'anon poate citi public.groups';
exception
  when insufficient_privilege then null;
end $$;

do $$
begin
  perform 1 from public.group_members;
  raise exception 'anon poate citi public.group_members';
exception
  when insufficient_privilege then null;
end $$;

do $$
begin
  perform 1 from public.profiles;
  raise exception 'anon poate citi public.profiles';
exception
  when insufficient_privilege then null;
end $$;

do $$
begin
  perform public.join_group('0000000000');
  raise exception 'anon poate apela join_group()';
exception
  when insufficient_privilege then null;
end $$;

rollback;
