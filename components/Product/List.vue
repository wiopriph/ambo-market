<script setup lang="ts">
import type { PostCard } from '~/types/post';
import { MAX_POSTS_PER_PAGE } from '~/composables/usePosts/constants';
import { useFeedback } from '~/composables/useFeedback';


const { openFeedback } = useFeedback();

interface ListProps {
  list?: PostCard[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyText?: string;
}


const props = withDefaults(defineProps<ListProps>(), {
  list: () => [],
  isLoading: false,
  emptyTitle: '',
  emptyText: '',
});

const hasList = computed(() => Array.isArray(props.list) && props.list.length);

const emptyTitle = computed(() => props.emptyTitle || 'Nada encontrado');
const emptyDescription = computed(() => props.emptyText || 'Não encontrámos o que procurava. Altere os critérios de pesquisa, os filtros selecionados ou a categoria.');
</script>

<template>
  <div
    v-if="isLoading"
    class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4"
  >
    <div
      v-for="index in MAX_POSTS_PER_PAGE"
      :key="index"
      class="flex flex-col overflow-hidden rounded-xl border border-default"
    >
      <USkeleton class="aspect-square w-full rounded-none" />

      <div class="p-3">
        <USkeleton class="h-5 w-20" />

        <USkeleton class="mt-2 h-4 w-4/5" />

        <USkeleton class="mt-2 h-3 w-1/3" />
      </div>
    </div>
  </div>

  <div
    v-else-if="hasList"
    class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4"
  >
    <ProductCard
      v-for="(product, index) in props.list"
      :key="index"
      :product="product"
      :priority="index < 5"
      :highPriority="index < 2"
    />
  </div>

  <div
    v-else
    class="mt-5 mb-10 flex flex-col items-center gap-3"
  >
    <UEmpty
      icon="i-lucide-package-search"
      :title="emptyTitle"
      :description="emptyDescription"
      class="mx-auto max-w-md"
    />

    <button
      type="button"
      class="text-sm text-muted underline underline-offset-4 transition hover:text-primary"
      @click="openFeedback('idea')"
    >
      Não encontrou o que procura? Diga-nos.
    </button>
  </div>
</template>
