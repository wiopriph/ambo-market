import { serverSupabaseClient } from '#supabase/server';
import { mapRowToPostCard, POST_CARD_COLUMNS } from '~~/server/utils/posts';
import { isUuid } from '~/utils/uuid';
import type { PostCard, PostsListResponse } from '~/types/post';


const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;

type SimilarityFilter = Partial<Record<'subcategory_id' | 'brand_id' | 'category_id', string>>;

/** Похожие объявления: от самого точного совпадения к свежим открытым. */
export default defineEventHandler(async (event): Promise<PostsListResponse> => {
  const client = await serverSupabaseClient(event);
  const id = event.context.params!.id as string;
  const requestedLimit = Number(getQuery(event).limit);
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ?
    Math.min(requestedLimit, MAX_LIMIT) :
    DEFAULT_LIMIT;

  if (!isUuid(id)) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  const { data: current, error: currentError } = await client
    .from('posts')
    .select('id, category_id, subcategory_id, brand_id')
    .eq('id', id)
    .maybeSingle();

  if (currentError) {
    throw createError({ statusCode: 500, statusMessage: currentError.message });
  }

  if (!current) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  const seenIds = new Set<string>([current.id]);
  const posts: PostCard[] = [];

  const addBatch = async (filter: SimilarityFilter) => {
    if (posts.length >= limit) {
      return;
    }

    let query = client
      .from('posts')
      .select(POST_CARD_COLUMNS)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(Math.min((limit - posts.length) * 2, 40));

    for (const [column, value] of Object.entries(filter)) {
      query = query.eq(column, value);
    }

    const { data, error } = await query;

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message });
    }

    for (const row of data ?? []) {
      if (!seenIds.has(row.id)) {
        seenIds.add(row.id);
        posts.push(mapRowToPostCard(row));
      }
    }
  };

  const { category_id: categoryId, subcategory_id: subcategoryId, brand_id: brandId } = current;

  if (subcategoryId && brandId) {
    await addBatch({ 'subcategory_id': subcategoryId, 'brand_id': brandId });
  }

  if (subcategoryId) {
    await addBatch({ 'subcategory_id': subcategoryId });
  }

  if (categoryId) {
    await addBatch({ 'category_id': categoryId });
  }

  await addBatch({});

  return { posts: posts.slice(0, limit) };
});
