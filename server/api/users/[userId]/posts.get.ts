import { serverSupabaseClient } from '#supabase/server';
import { getCityIdByName } from '~/constants/cities';
import { isUuid } from '~/utils/uuid';


// публично видимые статусы; hold (карантин по жалобам/блоклисту) и removed
// (снято модерацией) наружу не отдаём — ни в чужом профиле, ни в «Моих объявлениях»
const POST_STATUSES = ['open', 'closed'] as const;

type PostStatus = typeof POST_STATUSES[number];

const isStatus = (v: any): v is PostStatus => POST_STATUSES.includes(v);

const mapRowToPost = (row: any) => ({
  id: row.id,
  createdAt: row.created_at ?? null,
  preview: row.preview ?? (Array.isArray(row.images) ? row.images[0] : null),
  price: typeof row.price === 'number' ? row.price : null,
  description: row.description ?? null,
  location: {
    cityId: getCityIdByName(row.location_city ?? ''),
    cityName: row.location_city ?? row.location_display_name ?? null,
  },
  title: row.title ?? null,
  authorId: row.author_id ?? null,
  categoryId: row.category_id ?? null,
  subcategoryId: row.subcategory_id ?? null,
  brandId: row.brand_id ?? null,
  status: row.status ?? null,
});

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event);
  const userId = event.context.params!.userId as string;
  const q = getQuery(event);
  const status = typeof q.status === 'string' ? q.status : undefined;

  if (!isUuid(userId)) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' });
  }

  let s = client.from('posts')
    .select('*')
    .eq('author_id', userId)
    .order('created_at', { ascending: false });

  if (status && isStatus(status)) {
    s = s.eq('status', status);
  } else {
    s = s.in('status', [...POST_STATUSES]);
  }

  const { data, error } = await s;

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  return (data ?? []).map(mapRowToPost);
});
