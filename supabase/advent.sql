-- ============================================================================
-- VIBE Advent Calendar :: galeria de fotos que sube la gente
-- (Show Us Your Tree, Meme Challenge, AI Gingerbread House)
--
-- ADITIVO y aislado en el schema `advent`: NO toca `public` (Akira), `faroles`
-- ni `embrujada`. Idempotente (se puede correr varias veces).
--
-- COMO CORRERLO:
--   1. Supabase Dashboard > SQL Editor > pegar TODO este archivo > Run.
--   2. Project Settings > API > "Exposed schemas": agregar `advent` y guardar.
--   3. Leer la llave de moderacion (para el boton Hide del modo admin):
--        select value from advent.settings where key = 'mod_key';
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

-- 4. Moderacion: ocultar / mostrar con una llave secreta ----------------------------
--    La llave vive en advent.settings, que el cliente NO puede leer (sin grants).
create table if not exists advent.settings (
  key   text primary key,
  value text not null
);
alter table advent.settings enable row level security;
insert into advent.settings (key, value)
  values ('mod_key', replace(gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;

create or replace function advent.set_hidden(p_id uuid, p_key text, p_hidden boolean)
returns void
language plpgsql
security definer
set search_path = advent
as $$
begin
  if p_key is null or p_key <> (select value from advent.settings where key = 'mod_key') then
    raise exception 'not_allowed';
  end if;
  update advent.posts set hidden = p_hidden where id = p_id;
end;
$$;

-- 5. Grants --------------------------------------------------------------------------
--    Insert solo de las columnas que el cliente puede mandar (created_at y hidden
--    los pone la base).
grant usage on schema advent to anon, authenticated;
grant select on advent.posts to anon, authenticated;
grant insert (id, kind, author, caption, storage_path, thumb_path) on advent.posts to anon, authenticated;
revoke all on advent.settings from anon, authenticated;
revoke all on function advent.set_hidden(uuid, text, boolean) from public;
grant execute on function advent.set_hidden(uuid, text, boolean) to anon, authenticated;

-- 6. Storage: bucket publico exclusivo, solo JPEG, max 2 MB ----------------------------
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
