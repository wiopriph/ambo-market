<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core';
import { usePosts } from '~/composables/usePosts';
import type { Filters } from '~/composables/usePosts/types';
import { DEFAULT_FILTERS } from '~/constants/filters';
import { ALL_CITIES_NAME, CITIES } from '~/constants/cities';
import { getCategoryName } from '~/constants/categories';
import getObjectDifferences from '~/utils/getObjectDifferences';
import { SEARCH_SUBMIT, SELECT_CITY } from '~/constants/analytics-events';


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

const citiesList = computed(() => CITIES.map(city => ({
  label: city.name || ALL_CITIES_NAME,
  value: city.id,
})));

const currentCityLabel = computed(
  () => citiesList.value.find(c => c.value === cityId.value)?.label || ALL_CITIES_NAME,
);

const activeFiltersCount = computed(
  () => [categoryId.value, subcategoryId.value, brandId.value].filter(Boolean).length +
    Object.keys(attrs.value).length,
);

const buildParams = () => {
  const params: Record<string, string> = { cityId: cityId.value || 'all' };

  for (const key of ['categoryId', 'subcategoryId', 'brandId']) {
    const val = route.params[key];

    if (val) {
      params[key] = val as string;
    } else {
      break;
    }
  }

  return params;
};

const navigateDebounced = useDebounceFn((value: string) => {
  const params = buildParams();
  const query = getObjectDifferences({ ...currentFilters.value, q: value }, DEFAULT_FILTERS);

  pushEvent(SEARCH_SUBMIT, { query: value });
  navigateTo({ name: Object.keys(params).join('-'), params, query });
}, 600);

const searchQuery = computed({
  get: () => getFilter('q') || '',
  set: (value: string) => navigateDebounced(value),
});

const setCity = (newCityId: string) => {
  pushEvent(SELECT_CITY, { 'city_id': newCityId });

  const params = { ...buildParams(), cityId: newCityId || 'all' };

  navigateTo({ name: Object.keys(params).join('-'), params, query: { ...currentFilters.value } });
};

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
const isCityOpen = ref(false);

const selectCity = (newCityId: string) => {
  setCity(newCityId);
  isCityOpen.value = false;
};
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

    <UPopover
      v-model:open="isCityOpen"
      :content="{ align: 'start' }"
    >
      <button
        class="flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-left transition-colors hover:bg-accented/60 lg:h-7"
        :class="{ 'bg-accented/60': isCityOpen }"
        type="button"
      >
        <UIcon
          name="i-lucide-map-pin"
          class="size-3.5 shrink-0 text-muted"
        />

        <span
          class="max-w-24 truncate text-sm font-medium text-default sm:max-w-none"
          v-text="currentCityLabel"
        />
      </button>

      <template #content>
        <div class="w-48 py-1">
          <button
            v-for="city in citiesList"
            :key="city.value"
            class="flex w-full items-center px-3 py-2 text-sm transition hover:bg-elevated"
            :class="city.value === cityId ? 'text-primary font-medium' : 'text-highlighted'"
            type="button"
            @click="selectCity(city.value)"
          >
            {{ city.label }}
          </button>
        </div>
      </template>
    </UPopover>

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
