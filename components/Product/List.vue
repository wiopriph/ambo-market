<script setup lang="ts">
import type { Post } from '~/composables/usePosts/types';
import { MAX_POSTS_PER_PAGE } from '~/composables/usePosts/constants';
import { useFeedback } from '~/composables/useFeedback';
import { POST_STATUSES } from '~/constants/post-statuses';
import type { SharePlacement } from '~/utils/sharePost';


const { openFeedback } = useFeedback();

interface ListProps {
  list?: Post[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  /** показывает под активными объявлениями кнопки шеринга: только для списка своих объявлений */
  sharePlacement?: SharePlacement;
}


const props = withDefaults(defineProps<ListProps>(), {
  list: () => [],
  isLoading: false,
  emptyTitle: '',
  emptyText: '',
  sharePlacement: undefined,
});

const hasList = computed(() => Array.isArray(props.list) && props.list.length);

const emptyTitle = computed(() => props.emptyTitle || 'Nada encontrado');
const emptyDescription = computed(() => props.emptyText || 'Não encontrámos o que procurava. Altere os critérios de pesquisa, os filtros selecionados ou a categoria.');
</script>

<template>
  <div
    v-if="isLoading"
    class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
  >
    <div
      v-for="index in MAX_POSTS_PER_PAGE"
      :key="index"
      class="flex flex-col overflow-hidden rounded-2xl border border-default bg-default"
    >
      <USkeleton class="aspect-square w-full" />

      <div class="p-2.5">
        <USkeleton class="h-5 w-14" />

        <USkeleton class="h-4 w-4/5 mt-2" />
      </div>
    </div>
  </div>

  <div
    v-else-if="hasList"
    class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
  >
    <template
      v-for="(product, index) in props.list"
      :key="index"
    >
      <div
        v-if="sharePlacement"
        class="flex flex-col gap-1.5"
      >
        <ProductCard
          :product="product"
          :priority="index < 5"
          :highPriority="index < 2"
          class="flex-1"
        />

        <ProductShareButtons
          v-if="product.status === POST_STATUSES.OPEN"
          :post="{
            id: product.id,
            title: product.title,
            price: product.price,
            cityId: product.location?.cityId,
            categoryId: product.categoryId,
            subcategoryId: product.subcategoryId,
            brandId: product.brandId,
          }"
          :placement="sharePlacement"
          isCompact
        />
      </div>

      <ProductCard
        v-else
        :product="product"
        :priority="index < 5"
        :highPriority="index < 2"
      />
    </template>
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
