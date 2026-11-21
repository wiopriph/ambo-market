<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { getApiErrorStatus } from '~/utils/apiError';
import { getPostCardRoute } from '~/utils/getPostRoute';


useHead({ meta: [{ key: 'robots', name: 'robots', content: 'noindex, nofollow' }] });

// короткая ссылка /product/:id (уведомления модерации, шеринг) ведёт на канонический адрес
definePageMeta({
  middleware: defineNuxtRouteMiddleware(async (to) => {
    const api = useApi();

    try {
      const { post } = await api.posts.getById(String(to.params.productId));

      return navigateTo(getPostCardRoute(post), { redirectCode: 301 });
    } catch (error) {
      const isNotFound = getApiErrorStatus(error) === 404;

      throw createError({
        statusCode: isNotFound ? 404 : 500,
        statusMessage: isNotFound ? 'Product data not found' : 'Failed to load product data',
      });
    }
  }),
});
</script>
