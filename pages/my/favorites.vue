<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { useFavorites } from '~/composables/useFavorites';
import { usePosts } from '~/composables/usePosts';


useHead({ title: 'Favoritos - Ambo Market' });

const { favoriteIds } = useFavorites();
const { cityId } = usePosts();

const api = useApi();

const { data, status } = await useAsyncData('my-favorites', () => api.favorites.list());

// снятые с избранного карточки убираем сразу, без перезагрузки списка и скелетона
const removedIds = ref<string[]>([]);

watch(favoriteIds, (ids, oldIds) => {
  const removed = oldIds.filter(id => !ids.includes(id));

  if (removed.length) {
    removedIds.value = [...removedIds.value, ...removed];
  }
});

const posts = computed(() => (data.value?.posts ?? []).filter(post => !removedIds.value.includes(post.id)));
const isLoading = computed(() => status.value === 'pending');
</script>

<template>
  <div class="space-y-4">
    <h1 class="flex items-baseline gap-2 text-xl font-semibold text-highlighted sm:text-2xl">
      Favoritos

      <span
        v-if="posts.length"
        class="text-base font-normal text-muted"
      >
        {{ posts.length }}
      </span>
    </h1>

    <ProductList
      :list="posts"
      :isLoading="isLoading"
      emptyIcon="i-lucide-heart"
      emptyTitle="Ainda não tem favoritos"
      emptyText="Toque no coração de um anúncio para o guardar aqui."
      :hasFeedbackLink="false"
    >
      <template #emptyAction>
        <UButton
          label="Ver anúncios"
          color="neutral"
          variant="outline"
          :to="{ name: 'cityId', params: { cityId } }"
        />
      </template>
    </ProductList>
  </div>
</template>
