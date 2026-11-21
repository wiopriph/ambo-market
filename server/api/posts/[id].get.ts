import { serverSupabaseServiceRole } from '#supabase/server';
import { getCityIdByName } from '~/constants/cities';
import { isUuid } from '~/utils/uuid';


const mapRowToPost = (row: any) => ({
  id: row.id,
  categoryId: row.category_id ?? null,
  subcategoryId: row.subcategory_id ?? null,
  brandId: row.brand_id ?? null,
  createdAt: row.created_at ?? null,
  images: row.images || [],
  preview: row.preview ?? (Array.isArray(row.images) ? row.images[0] : null),
  price: typeof row.price === 'number' ? row.price : null,
  description: row.description ?? null,
  location: {
    cityId: getCityIdByName(row.location_city ?? ''),
    cityName: row.location_city ?? row.location_display_name ?? null,
  },
  title: row.title ?? null,
  status: row.status ?? null,
  authorId: row.author_id ?? null,
  attributes: row.attributes ?? null,
  viewsCount: typeof row.views_count === 'number' ? row.views_count : null,
});

export default defineEventHandler(async (event) => {
  const id = event.context.params!.id as string;

  if (!isUuid(id)) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  // service-role: клиентский доступ к profiles закрыт; телефон наружу
  // не отдаём (только hasContact), контакт — через /contact
  const client = serverSupabaseServiceRole(event);

  const { data: postRow, error: postErr } = await client
    .from('post_with_author')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (postErr) {
    throw createError({ statusCode: 500, statusMessage: postErr.message });
  }

  if (!postRow) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  const post = mapRowToPost(postRow);

  const user = {
    id: post.authorId,
    creationTime: null as string | null,
    name: null as string | null,
    photoURL: null as string | null,
    hasContact: false,
    activePostsCount: 0,
  };

  if (post.authorId) {
    const [{ data: profile, error: profErr }, { count: activeCount }] = await Promise.all([
      client
        .from('profiles')
        .select('display_name, avatar_url, phone, created_at')
        .eq('id', post.authorId)
        .maybeSingle(),
      client
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .eq('author_id', post.authorId)
        .eq('status', 'open'),
    ]);

    if (profErr) {
      throw createError({ statusCode: 500, statusMessage: profErr.message });
    }

    if (profile) {
      user.name = profile.display_name ?? null;
      user.photoURL = profile.avatar_url ?? null;
      user.creationTime = profile.created_at ?? null;
      // сам номер не отдаём (контакт — через /api/posts/[id]/contact по клику,
      // с rate-limit против парсинга базы), но факт наличия нужен UI,
      // чтобы не показывать «Mostrar contacto», ведущую в 404
      user.hasContact = !!profile.phone;
    }

    user.activePostsCount = activeCount ?? 0;
  }

  return { post, user };
});
