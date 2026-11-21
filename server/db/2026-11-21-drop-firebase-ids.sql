-- Удаление наследия Firebase: posts.fs_id, posts.user_id, user_id_map.
-- Применить в Supabase Dashboard -> SQL Editor ПОСЛЕ деплоя кода, который
-- перестал читать эти колонки: до деплоя прод упадёт на select по fs_id.
--
-- На 2026-11-21 постов без author_id нет (проверка ниже должна вернуть 0),
-- поэтому дозаполнять автора из user_id_map не нужно.

-- Проверка перед запуском: должно быть 0.
select count(*) from posts where author_id is null;

begin;

-- ссылается на user_id_map и posts.user_id; в коде не используется,
-- при этом была открыта анониму и отдавала id пользователей
drop function if exists find_users_without_posts();

-- view перечисляет колонки явно: без пересоздания drop column не пройдёт
drop view if exists post_with_author;

-- индексы posts_fs_id_idx, posts_user_idx, posts_user_created_idx
-- и ограничение posts_fs_id_key уходят вместе с колонками
alter table posts
  drop column if exists fs_id,
  drop column if exists user_id;

drop table if exists user_id_map;

create view post_with_author as
select
  p.id,
  p.title,
  p.description,
  p.price,
  p.status,
  p.brand_id,
  p.category_id,
  p.subcategory_id,
  p.is_safe_deal,
  p.preview,
  p.images,
  p.location_city,
  p.location_display_name,
  p.location_lat,
  p.location_lon,
  p.created_at,
  p.updated_at,
  p.author_id,
  p.attributes,
  p.views_count,
  p.fts,
  pr.display_name as author_name,
  pr.avatar_url as author_avatar,
  pr.created_at as author_created_at
from posts p
left join profiles pr on pr.id = p.author_id;

-- запись через view клиентам не нужна: раньше стоял grant all
grant select on post_with_author to anon, authenticated;
grant all on post_with_author to service_role;

commit;

-- Проверка после: поиск и страница объявления должны работать.
-- select id, author_name from post_with_author limit 1;
