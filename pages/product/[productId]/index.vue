<script setup lang="ts">
import type { Post } from '~/composables/usePosts/types';
import { getPostRoute } from '~/utils/getPostRoute';


useHead({ meta: [{ key: 'robots', name: 'robots', content: 'noindex, nofollow' }] });

definePageMeta({
  middleware: defineNuxtRouteMiddleware(async (to) => {
    try {
      const { post } = await $fetch<{ post: Post }>(`/api/posts/${to.params.productId}`);

      const route = getPostRoute({
        productId: post?.id,
        brandId: post?.brandId,
        subcategoryId: post?.subcategoryId,
        categoryId: post?.categoryId,
        cityId: post.location?.cityId ?? 'all',
      });

      return navigateTo(route, { redirectCode: 301 });
    } catch (error) {
      if (error?.statusCode === 404 || error?.message === 'Post not found') {
        throw createError({
          statusCode: 404,
          statusMessage: 'Product data not found',
        });
      }

      throw createError({
        statusCode: 500,
        statusMessage: 'Failed to load product data',
      });
    }
  }),
});
</script>
