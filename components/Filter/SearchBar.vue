<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core';
import { usePosts } from '~/composables/usePosts';
import type { Filters } from '~/composables/usePosts/types';
import { DEFAULT_FILTERS } from '~/constants/filters';
import { getCategoryName } from '~/constants/categories';
import getObjectDifferences from '~/utils/getObjectDifferences';
import { getListingRouteParams } from '~/utils/listingRouteParams';
import { SEARCH_SUBMIT } from '~/constants/analytics-events';


const route = useRoute();
const { pushEvent } = useAnalyticsEvent();

const {
  cityId,
  categoryId,
  subcategoryId,
  brandId,
  currentFilters,
  hasActiveFilters,
  getFilter,
  attrs,
} = usePosts();

const activeFiltersCount = computed(
  () => [categoryId.value, subcategoryId.value, brandId.value].filter(Boolean).length +
    Object.keys(attrs.value).length,
);

const navigateDebounced = useDebounceFn((value: string) => {
  const params = getListingRouteParams(route.params, cityId.value);
  const query = getObjectDifferences({ ...currentFilters.value, q: value }, DEFAULT_FILTERS);

  pushEvent(SEARCH_SUBMIT, { query: value });
  navigateTo({ name: Object.keys(params).join('-'), params, query });
}, 600);

const searchQuery = computed({
  get: () => getFilter('q') || '',
  set: (value: string) => navigateDebounced(value),
});

const removeFilter = (key: keyof Filters) => {
  const filters = { ...currentFilters.value };

  delete filters[key];
  navigateTo({ query: getObjectDifferences(filters, DEFAULT_FILTERS) });
};

const clearAllFilters = () => {
  navigateTo({ query: getObjectDifferences({ q: getFilter('q') }, DEFAULT_FILTERS) });
};

const criterionLabel = (key: string, value: string) => {
  if (key === 'minPrice') {
    return `Por ${value} kz`;
  }

  if (key === 'maxPrice') {
    return `Até ${value} kz`;
  }

  return value;
};

const searchPlaceholder = computed(() =>
  categoryId.value ?
    `Procurar em ${getCategoryName(categoryId.value)}...` :
    'O que procura?',
);

const isFilterOpen = ref(false);
</script>

<template>
  <div class="flex h-11 w-full items-center gap-1 rounded-full border border-default bg-elevated/50 pl-4 pr-1.5 transition-colors focus-within:border-accented lg:h-9 lg:pr-1">
    <div class="flex min-w-0 flex-1 items-center gap-2.5">
      <UIcon
        name="i-lucide-search"
        class="size-4.5 shrink-0 text-muted"
      />

      <input
        :value="searchQuery"
        :placeholder="searchPlaceholder"
        :aria-label="searchPlaceholder"
        class="w-full bg-transparent text-sm text-highlighted placeholder:text-muted outline-none"
        @input="searchQuery = ($event.target as HTMLInputElement).value"
      >
    </div>

    <!-- от md город стоит в служебной строке шапки -->
    <div class="md:hidden">
      <FilterCitySelect variant="search" />
    </div>

    <button
      :class="{ 'bg-accented/60': activeFiltersCount > 0 }"
      class="flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-2 transition-colors hover:bg-accented/60 lg:h-7 lg:min-w-7"
      type="button"
      aria-label="Filtros"
      @click="isFilterOpen = true"
    >
      <UIcon
        name="i-lucide-sliders-horizontal"
        class="size-4 text-default"
      />

      <UBadge
        v-if="activeFiltersCount"
        :label="String(activeFiltersCount)"
        color="primary"
        size="xs"
      />
    </button>
  </div>

  <div
    v-if="hasActiveFilters"
    class="md:hidden mt-2 flex flex-wrap items-center gap-2"
  >
    <UBadge
      v-for="(value, key) in currentFilters"
      :key="key"
      color="neutral"
      variant="soft"
      class="cursor-pointer gap-1 pr-1"
      @click="removeFilter(key as keyof Filters)"
    >
      {{ criterionLabel(String(key), String(value)) }}
      <UIcon
        name="i-lucide-x"
        class="size-3"
      />
    </UBadge>

    <UButton
      label="Limpar tudo"
      color="neutral"
      variant="ghost"
      size="xs"
      class="h-auto py-0.5"
      @click="clearAllFilters"
    />
  </div>

  <FilterModal
    v-model:open="isFilterOpen"
    @close="isFilterOpen = false"
  />
</template>
