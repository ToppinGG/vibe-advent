-- ============================================================================
-- VIBE Advent Calendar :: galeria de fotos que sube la gente
-- (Show Us Your Tree, Meme Challenge, AI Gingerbread House)
--
-- Vive aislado en el schema `advent` (proyecto Supabase propio, cuenta ToppinGG).
-- Idempotente: se puede correr varias veces.
--
-- COMO CORRERLO:
--   1. Supabase Dashboard > SQL Editor > pegar TODO este archivo > Run.
--   2. Project Settings > API > "Exposed schemas": agregar `advent` y guardar.
--   3. Crear el usuario admin (Authentication > Users) y agregarlo:
--        insert into advent.admins (user_id) select id from auth.users where email = '<correo>';
-- ============================================================================

create schema if not exists advent;

-- 1. Publicaciones ------------------------------------------------------------
--    storage_path = imagen completa, thumb_path = miniatura. Ambas viven en el
--    bucket `advent-photos`, dentro de una carpeta con el nombre del tipo.
create table if not exists advent.posts (
  id           uuid primary key,
  kind         text        not null check (kind in ('tree', 'meme', 'gingerbread')),
  author       text        not null check (char_length(btrim(author)) between 1 and 40),
  caption      text        check (caption is null or char_length(caption) <= 140),
  storage_path text        not null,
  thumb_path   text        not null,
  hidden       boolean     not null default false,
  created_at   timestamptz not null default now(),
  constraint posts_path_format check (
    storage_path = kind || '/' || id::text || '.jpg'
    and thumb_path = kind || '/' || id::text || '-t.jpg'
  )
);
create index if not exists posts_kind_created_idx on advent.posts (kind, created_at desc);

-- 2. Antiabuso: tope por persona y por hora --------------------------------------
create or replace function advent.posts_guard()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from advent.posts
        where kind = new.kind and lower(btrim(author)) = lower(btrim(new.author))) >= 5 then
    raise exception 'too_many_posts' using hint = 'Max 5 pictures per person in each activity.';
  end if;
  if (select count(*) from advent.posts where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'slow_down' using hint = 'Too many pictures right now, try again in a few minutes.';
  end if;
  return new;
end;
$$;

drop trigger if exists posts_guard on advent.posts;
create trigger posts_guard before insert on advent.posts
  for each row execute function advent.posts_guard();

-- 3. RLS: todos ven lo no oculto y publican; nadie edita ni borra desde el cliente
alter table advent.posts enable row level security;

drop policy if exists posts_public_read on advent.posts;
create policy posts_public_read on advent.posts
  for select using (hidden = false);

drop policy if exists posts_public_insert on advent.posts;
create policy posts_public_insert on advent.posts
  for insert with check (hidden = false);

-- 4. Admins del panel /admin --------------------------------------------------------
--    Son usuarios reales de Supabase Auth (Authentication > Users) que ademas estan
--    en esta tabla. Nada de claves metidas en el codigo.
create table if not exists advent.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table advent.admins enable row level security;

create or replace function advent.is_admin()
returns boolean
language sql
stable
security definer
set search_path = advent
as $$
  select exists (select 1 from advent.admins a where a.user_id = auth.uid());
$$;

drop policy if exists admins_self_read on advent.admins;
create policy admins_self_read on advent.admins
  for select to authenticated using (user_id = auth.uid());

-- los admins ven TODO (tambien lo oculto), pueden ocultar y borrar publicaciones
drop policy if exists posts_admin_read on advent.posts;
create policy posts_admin_read on advent.posts
  for select to authenticated using (advent.is_admin());

drop policy if exists posts_admin_update on advent.posts;
create policy posts_admin_update on advent.posts
  for update to authenticated using (advent.is_admin()) with check (advent.is_admin());

drop policy if exists posts_admin_delete on advent.posts;
create policy posts_admin_delete on advent.posts
  for delete to authenticated using (advent.is_admin());

-- 5. Lista de usernames del equipo -----------------------------------------------------
--    Solo los admins la leen y editan. El publico solo puede AUTOCOMPLETAR con
--    search_members (devuelve pocas coincidencias, nunca la lista completa).
create table if not exists advent.members (
  username   text primary key check (username ~ '^[a-z][a-z0-9._-]{1,29}$'),
  name       text check (name is null or char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);
alter table advent.members enable row level security;

drop policy if exists members_admin_all on advent.members;
create policy members_admin_all on advent.members
  for all to authenticated using (advent.is_admin()) with check (advent.is_admin());

create or replace function advent.search_members(p_q text)
returns table (username text, name text)
language sql
stable
security definer
set search_path = advent
as $$
  select m.username, m.name
  from advent.members m
  where char_length(btrim(p_q)) >= 2
    and (starts_with(lower(m.username), lower(btrim(p_q)))
         or position(lower(btrim(p_q)) in lower(coalesce(m.name, ''))) > 0)
  order by m.username
  limit 8;
$$;

-- limpieza del esquema anterior (moderacion con llave secreta)
drop function if exists advent.set_hidden(uuid, text, boolean);
drop table if exists advent.settings;

-- 6. Grants ---------------------------------------------------------------------------------
--    Insert publico solo de las columnas que el cliente puede mandar (created_at y
--    hidden los pone la base).
grant usage on schema advent to anon, authenticated;
grant select on advent.posts to anon, authenticated;
grant insert (id, kind, author, caption, storage_path, thumb_path) on advent.posts to anon, authenticated;
grant update (hidden), delete on advent.posts to authenticated;
grant select on advent.admins to authenticated;
grant select, insert, update, delete on advent.members to authenticated;
revoke all on function advent.is_admin() from public;
grant execute on function advent.is_admin() to anon, authenticated;
revoke all on function advent.search_members(text) from public;
grant execute on function advent.search_members(text) to anon, authenticated;

-- 7. Storage: bucket publico exclusivo, solo JPEG, max 2 MB ----------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('advent-photos', 'advent-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists advent_obj_read on storage.objects;
create policy advent_obj_read on storage.objects
  for select using (bucket_id = 'advent-photos');

-- subir solo con el nombre `<tipo>/<uuid>.jpg` o `<tipo>/<uuid>-t.jpg`; sin update ni delete
drop policy if exists advent_obj_insert on storage.objects;
create policy advent_obj_insert on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'advent-photos'
    and name ~ '^(tree|meme|gingerbread)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(-t)?\.jpg$'
  );

-- los admins pueden borrar archivos del bucket (al eliminar una publicacion)
drop policy if exists advent_obj_admin_delete on storage.objects;
create policy advent_obj_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'advent-photos' and advent.is_admin());

-- 8. Leaderboard de los juegos con tiempo (Spot, Puzzle, Word Search) ---------------------
--    Una fila por tiempo guardado. El leaderboard toma el mejor tiempo de cada persona.
--    El tiempo lo manda el navegador, asi que no es a prueba de trampa: hay un minimo por
--    juego (nadie resuelve esto mas rapido) y topes por persona y por hora; los admins
--    pueden borrar cualquier tiempo desde /admin.
create table if not exists advent.scores (
  id         uuid primary key default gen_random_uuid(),
  game       text        not null check (game in ('spot', 'puzzle', 'wordsearch')),
  author     text        not null check (char_length(btrim(author)) between 1 and 40),
  seconds    integer     not null check (seconds between 1 and 3600),
  created_at timestamptz not null default now()
);
create index if not exists scores_game_seconds_idx on advent.scores (game, seconds);

create or replace function advent.scores_guard()
returns trigger
language plpgsql
as $$
declare
  v_min integer;
begin
  v_min := case new.game when 'spot' then 10 when 'puzzle' then 12 else 20 end;
  if new.seconds < v_min then
    raise exception 'too_fast' using hint = 'That time is too fast to be real.';
  end if;
  if (select count(*) from advent.scores
        where game = new.game and lower(btrim(author)) = lower(btrim(new.author))) >= 30 then
    raise exception 'too_many_scores' using hint = 'Too many saved times for this game.';
  end if;
  if (select count(*) from advent.scores where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'slow_down' using hint = 'Too many times right now, try again in a few minutes.';
  end if;
  return new;
end;
$$;

drop trigger if exists scores_guard on advent.scores;
create trigger scores_guard before insert on advent.scores
  for each row execute function advent.scores_guard();

alter table advent.scores enable row level security;

drop policy if exists scores_public_read on advent.scores;
create policy scores_public_read on advent.scores for select using (true);

drop policy if exists scores_public_insert on advent.scores;
create policy scores_public_insert on advent.scores for insert with check (true);

drop policy if exists scores_admin_delete on advent.scores;
create policy scores_admin_delete on advent.scores
  for delete to authenticated using (advent.is_admin());

-- mejor tiempo de cada persona en cada juego (lo que lee el leaderboard)
create or replace view advent.best_scores
with (security_invoker = true) as
select distinct on (game, lower(btrim(author))) game, author, seconds, created_at
from advent.scores
order by game, lower(btrim(author)), seconds asc, created_at asc;

grant select on advent.scores, advent.best_scores to anon, authenticated;
grant insert (game, author, seconds) on advent.scores to anon, authenticated;
grant delete on advent.scores to authenticated;
