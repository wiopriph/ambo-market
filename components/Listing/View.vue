<script setup lang="ts">
import { MAX_POSTS_PER_PAGE } from '~/composables/usePosts/constants';
import type { PostCard } from '~/types/post';
import type { ListingBreadcrumb, ListingPill } from '~/utils/listingNav';


const props = withDefaults(defineProps<{
  heading: string;
  posts: PostCard[];
  page: number;
  totalPages: number;
  isLoading?: boolean;
  breadcrumbs?: ListingBreadcrumb[];
  pills?: ListingPill[];
  pillsClass?: string;
}>(), {
  isLoading: false,
  breadcrumbs: () => [],
  pills: () => [],
  pillsClass: '',
});

const emit = defineEmits<{
  pageChange: [];
}>();

const hasPagination = computed(() => props.totalPages > 1);
const totalItems = computed(() => props.totalPages * MAX_POSTS_PER_PAGE);
const isFirstPage = computed(() => props.page === 1);
</script>

<template>
  <div class="space-y-4">
    <UIBreadcrumbs
      v-if="breadcrumbs.length"
      :items="breadcrumbs"
      class="hidden sm:flex"
    />

    <h1
      class="text-xl font-semibold text-highlighted sm:text-2xl"
      v-text="heading"
    />

    <CategoryPills
      v-if="pills.length"
      :list="pills"
      :class="pillsClass"
    />

    <ProductList
      :list="posts"
      :isLoading="isLoading"
    />

    <div
      v-if="hasPagination"
      class="flex justify-center"
    >
      <UIPagination
        :page="page"
        :total="totalItems"
        :itemsPerPage="MAX_POSTS_PER_PAGE"
        @change="emit('pageChange')"
      />
    </div>

    <!-- SEO-текст только на первой странице: на остальных он был бы дублем -->
    <UITextRoll
      v-if="isFirstPage"
      class="mt-10 border-t border-default pt-8"
    >
      <slot name="seoText" />
    </UITextRoll>
  </div>
</template>
