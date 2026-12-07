<script setup lang="ts">
import type { RouteLocationRaw } from '#vue-router';


interface CategoryCard {
  title: string;
  shortTitle?: string;
  icon?: string;
  route: RouteLocationRaw;
}

export interface CategoryPillsProps {
  list: CategoryCard[];
}


const props = defineProps<CategoryPillsProps>();

// плитки только когда иконка есть у всех: у брендов и моделей их нет
const hasIcons = computed(() => props.list.every(category => !!category.icon));
</script>

<template>
  <nav
    v-if="props.list?.length"
    aria-label="Category navigation"
  >
    <div
      v-if="hasIcons"
      class="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:gap-x-2 sm:gap-y-4 sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <NuxtLink
        v-for="category in props.list"
        :key="category.title"
        :to="category.route"
        :title="category.title"
        class="group flex w-[76px] shrink-0 flex-col items-center gap-2"
      >
        <span class="flex size-14 items-center justify-center rounded-2xl border border-default bg-elevated/50 text-highlighted transition-colors group-hover:border-accented group-hover:bg-elevated">
          <UIcon
            :name="category.icon"
            class="size-6"
          />
        </span>

        <span
          class="line-clamp-2 w-full hyphens-auto text-center text-xs font-medium leading-tight text-muted transition-colors group-hover:text-highlighted"
          v-text="category.shortTitle || category.title"
        />
      </NuxtLink>
    </div>

    <div
      v-else
      class="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <UButton
        v-for="category in props.list"
        :key="category.title"
        :to="category.route"
        color="neutral"
        variant="soft"
        class="shrink-0 rounded-full px-3.5 py-2"
      >
        <span
          class="max-w-[200px] truncate text-sm font-medium text-highlighted"
          v-text="category.title"
        />
      </UButton>
    </div>
  </nav>
</template>
