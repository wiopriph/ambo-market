<script setup lang="ts">
import { usePosts } from '~/composables/usePosts';
import { ALL_CITIES_NAME, CITIES } from '~/constants/cities';
import { SELECT_CITY } from '~/constants/analytics-events';
import { getListingRouteParams } from '~/utils/listingRouteParams';


defineProps<{
  // search: внутри строки поиска на мобилке; bar: в служебной строке шапки на десктопе
  variant: 'search' | 'bar';
}>();

const route = useRoute();
const { pushEvent } = useAnalyticsEvent();
const { cityId, currentFilters } = usePosts();

const citiesList = CITIES.map(city => ({
  label: city.name || ALL_CITIES_NAME,
  value: city.id,
}));

const currentCityLabel = computed(
  () => citiesList.find(city => city.value === cityId.value)?.label || ALL_CITIES_NAME,
);

const isOpen = ref(false);

const selectCity = (newCityId: string) => {
  pushEvent(SELECT_CITY, { 'city_id': newCityId });
  isOpen.value = false;

  const params = getListingRouteParams(route.params, newCityId);

  navigateTo({ name: Object.keys(params).join('-'), params, query: { ...currentFilters.value } });
};
</script>

<template>
  <UPopover
    v-model:open="isOpen"
    :content="{ align: 'start' }"
  >
    <button
      v-if="variant === 'search'"
      class="flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-left transition-colors hover:bg-accented/60"
      :class="{ 'bg-accented/60': isOpen }"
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

    <button
      v-else
      class="flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-highlighted"
      :class="{ 'text-highlighted': isOpen }"
      type="button"
    >
      <UIcon
        name="i-lucide-map-pin"
        class="size-4 shrink-0"
      />

      <span v-text="currentCityLabel" />

      <UIcon
        name="i-lucide-chevron-down"
        class="size-3.5 shrink-0"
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
</template>
