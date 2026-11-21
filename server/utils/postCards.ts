import { getCityIdByName } from '~/constants/cities';


// snake_case строки posts -> поля карточки объявления для блоков на странице объявления
export function mapRowToPostCard(row: any) {
  return {
    id: row.id,
    fsId: row.fs_id ?? null,
    categoryId: row.category_id ?? null,
    subcategoryId: row.subcategory_id ?? null,
    brandId: row.brand_id ?? null,
    createdAt: row.created_at ?? null,
    preview: row.preview ?? (Array.isArray(row.images) ? row.images[0] : null),
    price: typeof row.price === 'number' ? row.price : null,
    description: row.description ?? null,
    location: {
      cityId: getCityIdByName(row.location_city ?? ''),
      cityName: row.location_city ?? row.location_display_name ?? null,
    },
    title: row.title ?? null,
    userId: row.user_id ?? null,
    authorId: row.author_id ?? null,
    status: row.status ?? null,
  };
}
