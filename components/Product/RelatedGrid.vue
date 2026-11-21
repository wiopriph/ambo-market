<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import type { Post as ProductPost } from '~/types/product';
import formatCurrency from '~/utils/formatCurrency';
import { getPostRoute } from '~/utils/getPostRoute';


withDefaults(defineProps<{
  title: string;
  posts: ProductPost[];
  /** ссылка "все объявления" справа от заголовка */
  moreTo?: RouteLocationRaw;
  moreLabel?: string;
}>(), {
  moreTo: undefined,
  moreLabel: '',
});

const emit = defineEmits<{
  select: [post: ProductPost];
  more: [];
}>();

const getPostTo = (product: ProductPost) => getPostRoute({
  cityId: product.location?.cityId ?? 'all',
  categoryId: product.categoryId,
  subcategoryId: product.subcategoryId,
  brandId: product.brandId,
  productId: product.id,
});
</script>

<template>
  <div v-if="posts.length">
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2
        class="text-sm font-semibold text-highlighted"
        v-text="title"
      />

      <NuxtLink
        v-if="moreTo && moreLabel"
        :to="moreTo"
        class="shrink-0 text-xs font-medium text-primary hover:underline"
        @click="emit('more')"
      >
        {{ moreLabel }}
      </NuxtLink>
    </div>

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <NuxtLink
        v-for="relatedPost in posts"
        :key="relatedPost.id"
        :to="getPostTo(relatedPost)"
        class="group overflow-hidden rounded-2xl border border-default bg-default transition hover:border-primary/40 hover:shadow-sm"
        @click="emit('select', relatedPost)"
      >
        <div class="relative aspect-square overflow-hidden bg-muted">
          <img
            v-if="relatedPost.preview"
            :src="relatedPost.preview"
            :alt="relatedPost.title"
            class="size-full object-cover transition group-hover:scale-105"
            loading="lazy"
          >

          <UEmpty
            v-else
            icon="i-lucide-image-off"
            title="Sem foto"
            class="h-full"
          />
        </div>

        <div class="p-3">
          <p
            class="truncate text-sm font-bold text-highlighted"
            v-text="formatCurrency(relatedPost.price)"
          />

          <p
            class="mt-0.5 line-clamp-2 text-xs text-muted"
            v-text="relatedPost.title"
          />
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
