import { getCityIdByName } from '~/constants/cities';
import type { Post, PostAttributes, PostCard, PostStatus } from '~/types/post';
import type { Tables } from '~/types/database.types';


type PostRow = Tables<'posts'> | Tables<'post_with_author'>;

/** Колонки posts, которых достаточно для карточки: списки не тянут фото и атрибуты. */
export const POST_CARD_COLUMNS =
  'id, category_id, subcategory_id, brand_id, title, description, price, status, preview, images, location_city, location_display_name, created_at, author_id';

type PostCardRow = Pick<
  PostRow,
  'id' | 'category_id' | 'subcategory_id' | 'brand_id' | 'title' | 'description' | 'price' | 'status' |
  'preview' | 'images' | 'location_city' | 'location_display_name' | 'created_at' | 'author_id'
>;

const getImages = (images: unknown): string[] => (Array.isArray(images) ? images as string[] : []);

export function mapRowToPostCard(row: PostCardRow): PostCard {
  return {
    // id у строки view nullable только по типам: это первичный ключ posts
    id: row.id as string,
    categoryId: row.category_id ?? null,
    subcategoryId: row.subcategory_id ?? null,
    brandId: row.brand_id ?? null,
    title: row.title ?? null,
    description: row.description ?? null,
    price: typeof row.price === 'number' ? row.price : null,
    status: (row.status ?? null) as PostStatus | null,
    // у старых объявлений превью нет: карточке достаётся первое фото
    preview: row.preview ?? getImages(row.images)[0] ?? null,
    location: {
      cityId: getCityIdByName(row.location_city ?? ''),
      cityName: row.location_city ?? row.location_display_name ?? null,
    },
    createdAt: row.created_at ?? null,
    authorId: row.author_id ?? null,
  };
}

export function mapRowToPost(row: PostRow): Post {
  return {
    ...mapRowToPostCard(row),
    images: getImages(row.images),
    attributes: (row.attributes ?? null) as PostAttributes | null,
    viewsCount: typeof row.views_count === 'number' ? row.views_count : null,
  };
}
