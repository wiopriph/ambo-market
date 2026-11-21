import { serverSupabaseClient } from '#supabase/server';
import { mapRowToPostCard, POST_CARD_COLUMNS } from '~~/server/utils/posts';
import type { PostsSearchResponse } from '~/types/post';
import { getCityById, getCityIdByName } from '~/constants/cities';
import { getFilterableAttributeFields } from '~/constants/productAttributes';


const isNum = (value: unknown): value is number => typeof value === 'number' && !Number.isNaN(value);

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const toPositiveInt = (value: unknown, fallback: number) => {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export default defineEventHandler(async (event): Promise<PostsSearchResponse> => {
  const query = getQuery(event);
  const client = await serverSupabaseClient(event);

  const categoryId = query.categoryId as string | undefined;
  const subcategoryId = query.subcategoryId as string | undefined;
  const brandId = query.brandId as string | undefined;
  const cityId = query.cityId as string | undefined;
  const searchText = (query.search as string) || '';
  const minPrice = query.minPrice ? Number(query.minPrice) : undefined;
  const maxPrice = query.maxPrice ? Number(query.maxPrice) : undefined;
  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(toPositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const offset = (page - 1) * limit;

  let search = client.from('posts')
    .select(POST_CARD_COLUMNS, { count: 'exact' })
    .eq('status', 'open');

  if (categoryId) {
    search = search.eq('category_id', categoryId);
  }

  if (subcategoryId) {
    search = search.eq('subcategory_id', subcategoryId);
  }

  if (brandId) {
    search = search.eq('brand_id', brandId);
  }

  if (isNum(minPrice)) {
    search = search.gte('price', minPrice);
  }

  if (isNum(maxPrice)) {
    search = search.lte('price', maxPrice);
  }

  const city = cityId ? getCityById(cityId) : undefined;

  if (city?.id && city.id !== 'all') {
    search = search.eq('location_city', city.name);
  }

  if (searchText) {
    // полнотекстовый поиск: морфология (casas→casa, vendo→vender),
    // без учёта акцентов (movel→móvel), title весит больше description.
    // websearch — терпимый к вводу парсер (пробелы = И, кавычки = фраза).
    search = search.textSearch('fts', searchText, { type: 'websearch', config: 'pt_unaccent' });
  }

  // Фильтры по атрибутам (attr_fuel=diesel,gasoline / attr_year_min=2015 / attr_furnished=1).
  // Ключи берём только из схемы категории — значения из URL никогда не попадают в путь колонки.
  if (categoryId && subcategoryId) {
    for (const field of getFilterableAttributeFields(categoryId, subcategoryId)) {
      if (field.type === 'select') {
        const raw = query[`attr_${field.key}`] as string | undefined;

        if (raw) {
          const allowed = new Set((field.options ?? []).map(option => option.value));
          const values = raw.split(',').filter(value => allowed.has(value));

          if (values.length) {
            search = search.in(`attributes->>${field.key}`, values);
          }
        }
      }

      if (field.type === 'number') {
        const min = Number(query[`attr_${field.key}_min`]);
        const max = Number(query[`attr_${field.key}_max`]);

        // attributes->key — сравнение как jsonb-число (значения нормализуются при создании поста)
        if (isNum(min)) {
          search = search.gte(`attributes->${field.key}`, min);
        }

        if (isNum(max)) {
          search = search.lte(`attributes->${field.key}`, max);
        }
      }

      if (field.type === 'boolean' && query[`attr_${field.key}`] === '1') {
        search = search.eq(`attributes->${field.key}`, true);
      }
    }
  }

  search = search.order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await search;

  // страница за пределами выдачи: PostgREST отвечает 416, для нас это пустой список
  if (error && error.code === 'PGRST103') {
    return { posts: [], resultsCount: 0, page };
  }

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message });
  }

  const posts = (data ?? []).map(mapRowToPostCard);

  return {
    posts,
    resultsCount: count ?? posts.length,
    page,
  };
});
