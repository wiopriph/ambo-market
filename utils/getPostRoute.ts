import type { PostCard } from '~/types/post';


type PostRouteInput = {
  productId: string;
  cityId: string;
  categoryId: string | null;
  subcategoryId?: string | null;
  brandId?: string | null;
};

export function getPostRoute(post: PostRouteInput) {
  const {
    productId,
    cityId,
    categoryId,
    subcategoryId,
    brandId,
  } = post;

  if (categoryId && subcategoryId && brandId) {
    return {
      name: 'cityId-categoryId-subcategoryId-brandId-productId',
      params: {
        cityId,
        categoryId,
        subcategoryId,
        brandId,
        productId,
      },
    };
  }

  if (categoryId && subcategoryId) {
    return {
      name: 'cityId-categoryId-subcategoryId-productId',
      params: { cityId, categoryId, subcategoryId, productId },
    };
  }

  return {
    name: 'cityId-categoryId-productId',
    params: { cityId, categoryId: categoryId ?? '', productId },
  };
}

export function getPostCardRoute(
  post: Pick<PostCard, 'id' | 'categoryId' | 'subcategoryId' | 'brandId' | 'location'>,
) {
  return getPostRoute({
    productId: post.id,
    cityId: post.location.cityId,
    categoryId: post.categoryId,
    subcategoryId: post.subcategoryId,
    brandId: post.brandId,
  });
}
