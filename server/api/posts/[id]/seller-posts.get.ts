import { serverSupabaseClient } from '#supabase/server';
import { mapRowToPostCard } from '~~/server/utils/postCards';


const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 12;

const isFirestoreId = (value: string) => /^[A-Za-z0-9]{20}$/.test(value);

/** Другие активные объявления того же продавца, свежие первыми. */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event);
  const id = event.context.params!.id as string;
  const requestedLimit = Number(getQuery(event).limit);
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ?
    Math.min(requestedLimit, MAX_LIMIT) :
    DEFAULT_LIMIT;

  const { data: current, error: currentError } = await client
    .from('posts')
    .select('id, author_id, user_id')
    .eq(isFirestoreId(id) ? 'fs_id' : 'id', id)
    .maybeSingle();

  if (currentError) {
    throw createError({ statusCode: 500, statusMessage: currentError.message });
  }

  if (!current) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  // у старых объявлений из Firebase автор записан только в user_id
  const ownerColumn = current.author_id ? 'author_id' : 'user_id';
  const ownerId = current.author_id ?? current.user_id;

  if (!ownerId) {
    return { posts: [] };
  }

  const { data: rows, error } = await client
    .from('posts')
    .select('*')
    .eq(ownerColumn, ownerId)
    .eq('status', 'open')
    .neq('id', current.id)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  return { posts: (rows ?? []).map(mapRowToPostCard) };
});
