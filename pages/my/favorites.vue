<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { useFavorites } from '~/composables/useFavorites';


useHead({ title: 'Favoritos - Ambo Market' });

const { favoriteIds } = useFavorites();

const api = useApi();

const { data, status, refresh } = await useAsyncData('my-favorites', () => api.favorites.list());

const posts = computed(() => data.value?.posts ?? []);
const isLoading = computed(() => status.value === 'pending');

// удаление из избранного на этой же странице -> обновляем список
watch(favoriteIds, (ids, oldIds) => {
  // реагируем только на реальное изменение (не на первичную загрузку id при логине)
  if (ids.length !== oldIds.length) {
    refresh();
  }
});
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
      Favoritos
    </h1>

    <ProductList
      :list="posts"
      :isLoading="isLoading"
      emptyTitle="Ainda não tem favoritos"
      emptyText="Toque no coração de um anúncio para o guardar aqui."
      :hasFeedbackLink="false"
    />
  </div>
</template>
