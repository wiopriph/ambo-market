<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import type { PostCard } from '~/types/post';
import formatCurrency from '~/utils/formatCurrency';
import { getPostCardRoute } from '~/utils/getPostRoute';


withDefaults(defineProps<{
  title: string;
  posts: PostCard[];
  /** ссылка "все объявления" справа от заголовка */
  moreTo?: RouteLocationRaw;
  moreLabel?: string;
}>(), {
  moreTo: undefined,
  moreLabel: '',
});

const emit = defineEmits<{
  select: [post: PostCard];
  more: [];
}>();

const getPostTo = (product: PostCard) => getPostCardRoute(product);
</script>

<template>
  <div v-if="posts.length">
    <div class="mb-4 flex items-baseline justify-between gap-3">
      <h2
        class="text-lg font-semibold text-highlighted"
        v-text="title"
      />

      <NuxtLink
        v-if="moreTo && moreLabel"
        :to="moreTo"
        class="shrink-0 text-sm font-medium text-primary hover:underline"
        @click="emit('more')"
      >
        {{ moreLabel }}
      </NuxtLink>
    </div>

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
      <NuxtLink
        v-for="relatedPost in posts"
        :key="relatedPost.id"
        :to="getPostTo(relatedPost)"
        class="group overflow-hidden rounded-xl border border-default bg-default transition-colors hover:border-accented"
        @click="emit('select', relatedPost)"
      >
        <div class="relative aspect-square overflow-hidden bg-elevated">
          <img
            v-if="relatedPost.preview"
            :src="relatedPost.preview"
            :alt="relatedPost.title ?? ''"
            class="size-full object-cover transition-opacity group-hover:opacity-90"
            loading="lazy"
          >

          <UEmpty
            v-else
            icon="i-lucide-image-off"
            title="Sem foto"
            size="sm"
            class="h-full py-0 sm:py-0"
          />
        </div>

        <div class="p-3">
          <p
            class="truncate text-base font-semibold text-highlighted"
            v-text="formatCurrency(relatedPost.price)"
          />

          <p
            class="mt-0.5 line-clamp-2 text-sm leading-snug text-default"
            v-text="relatedPost.title"
          />
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
