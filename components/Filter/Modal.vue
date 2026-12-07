<script setup lang="ts">
import { usePosts } from '~/composables/usePosts';
import { CATEGORIES } from '~/constants/categories';
import { DEFAULT_FILTERS } from '~/constants/filters';
import getObjectDifferences from '~/utils/getObjectDifferences';
import { ALL_CITIES_NAME, CITIES } from '~/constants/cities';
import { getAttributeFieldLabel, getFilterableAttributeFields } from '~/constants/productAttributes';
import { SELECT_BRAND, SELECT_CATEGORY, SELECT_CITY, SELECT_SUBCATEGORY } from '~/constants/analytics-events';


const open = defineModel<boolean>({ default: false });

const emit = defineEmits<{ close: [] }>();

const {
  cityId,
  categoryId,
  subcategoryId,
  brandId,
  currentFilters,
  getFilter,
  attrs,
} = usePosts();

const newCityId = ref('');
const newCategoryId = ref('');
const newSubcategoryId = ref('');
const newBrandId = ref('');
const newMinPrice = ref('');
const newMaxPrice = ref('');

const citiesItems = computed(() =>
  CITIES.map(({ id, name }) => ({ value: id, label: name || ALL_CITIES_NAME })),
);

const categoriesItems = computed(() =>
  CATEGORIES.map(({ id, name }) => ({ value: id, label: name })),
);

const subcategoriesItems = computed(() => {
  const category = CATEGORIES.find(cat => cat.id === newCategoryId.value);

  return category?.subcategories?.map(({ id, name }) => ({ value: id, label: name })) ?? [];
});

const brandsItems = computed(() => {
  const category = CATEGORIES.find(cat => cat.id === newCategoryId.value);
  const subcategory = category?.subcategories?.find(sc => sc.id === newSubcategoryId.value);

  return subcategory?.brands?.map(({ id, name }) => ({ value: id, label: name })) ?? [];
});


const attributeFields = computed(() =>
  getFilterableAttributeFields(newCategoryId.value, newSubcategoryId.value));

// значения контролов: field.key -> string[] (select) | boolean, `${key}_min`/`${key}_max` -> string
const newAttrs = ref<Record<string, any>>({});

const resetAttrControls = () => {
  const controls: Record<string, any> = {};

  for (const field of attributeFields.value) {
    if (field.type === 'select') {
      controls[field.key] = [];
    }

    if (field.type === 'boolean') {
      controls[field.key] = false;
    }

    if (field.type === 'number') {
      controls[`${field.key}_min`] = '';
      controls[`${field.key}_max`] = '';
    }
  }

  newAttrs.value = controls;
};

const fillAttrControlsFromState = () => {
  resetAttrControls();

  for (const field of attributeFields.value) {
    if (field.type === 'select') {
      const raw = attrs.value[`attr_${field.key}`];

      if (raw) {
        newAttrs.value[field.key] = raw.split(',');
      }
    }

    if (field.type === 'boolean' && attrs.value[`attr_${field.key}`] === '1') {
      newAttrs.value[field.key] = true;
    }

    if (field.type === 'number') {
      newAttrs.value[`${field.key}_min`] = attrs.value[`attr_${field.key}_min`] ?? '';
      newAttrs.value[`${field.key}_max`] = attrs.value[`attr_${field.key}_max`] ?? '';
    }
  }
};

const buildAttrQuery = () => {
  const result: Record<string, string> = {};

  for (const field of attributeFields.value) {
    if (field.type === 'select') {
      const values = (newAttrs.value[field.key] ?? []).filter(Boolean);

      if (values.length) {
        result[`attr_${field.key}`] = values.join(',');
      }
    }

    if (field.type === 'boolean' && newAttrs.value[field.key]) {
      result[`attr_${field.key}`] = '1';
    }

    if (field.type === 'number') {
      const min = newAttrs.value[`${field.key}_min`];
      const max = newAttrs.value[`${field.key}_max`];

      if (min) {
        result[`attr_${field.key}_min`] = String(min);
      }

      if (max) {
        result[`attr_${field.key}_max`] = String(max);
      }
    }
  }

  return result;
};

watch(open, (val) => {
  if (val) {
    newCityId.value = cityId.value;
    newCategoryId.value = categoryId.value;
    newSubcategoryId.value = subcategoryId.value;
    newBrandId.value = brandId.value;
    newMinPrice.value = getFilter('minPrice') as string || '';
    newMaxPrice.value = getFilter('maxPrice') as string || '';
    fillAttrControlsFromState();
  }
});

// сбросы - только на действия пользователя (не на программную инициализацию при открытии)
const onCategoryChange = (value: string) => {
  pushEvent(SELECT_CATEGORY, { 'category_id': value });
  newSubcategoryId.value = '';
  newBrandId.value = '';
  nextTick(resetAttrControls);
};

const onSubcategoryChange = (value: string) => {
  pushEvent(SELECT_SUBCATEGORY, { 'subcategory_id': value });
  newBrandId.value = '';
  nextTick(resetAttrControls);
};

const route = useRoute();
const { pushEvent } = useAnalyticsEvent();

const updateFilters = () => {
  const query = {
    ...getObjectDifferences(
      { ...currentFilters.value, minPrice: newMinPrice.value, maxPrice: newMaxPrice.value },
      DEFAULT_FILTERS,
    ),
    ...buildAttrQuery(),
  };
  const params: Record<string, string> = { cityId: newCityId.value || 'all' };

  for (const [key, value] of [
    ['categoryId', newCategoryId.value],
    ['subcategoryId', newSubcategoryId.value],
    ['brandId', newBrandId.value],
  ]) {
    if (value) {
      params[key] = value;
    } else {
      break;
    }
  }

  emit('close');
  navigateTo({ name: Object.keys(params).join('-'), params, query });
};

const clearAllFilters = () => {
  const cityIdParam = (route.params.cityId as string) || cityId.value || 'all';

  emit('close');

  navigateTo({
    name: 'cityId',
    params: { cityId: cityIdParam },
    query: getObjectDifferences({ q: currentFilters.value.q }, DEFAULT_FILTERS),
  });
};
</script>

<template>
  <UDrawer
    v-model:open="open"
    direction="bottom"
    title="Filtros"
    description="Filtrar anúncios por categoria, preço e características"
    :ui="{ description: 'sr-only' }"
  >
    <template #header>
      <div class="mx-auto flex w-full max-w-xl items-center justify-between">
        <span class="font-semibold text-highlighted">Filtros</span>

        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="Fechar"
          @click="emit('close')"
        />
      </div>
    </template>

    <template #body>
      <div class="mx-auto flex max-h-[60vh] w-full max-w-xl flex-col gap-5 overflow-y-auto px-px pb-1">
        <!-- от md город выбирается в служебной строке шапки -->
        <UFormField
          label="Cidade"
          class="md:hidden"
        >
          <USelect
            v-model="newCityId"
            :items="citiesItems"
            :placeholder="ALL_CITIES_NAME"
            valueKey="value"
            labelKey="label"
            size="lg"
            class="w-full"
            @update:model-value="pushEvent(SELECT_CITY, { city_id: $event })"
          />
        </UFormField>

        <UFormField label="Categoria">
          <USelect
            v-model="newCategoryId"
            :items="categoriesItems"
            placeholder="Todas as categorias"
            valueKey="value"
            labelKey="label"
            size="lg"
            class="w-full"
            @update:model-value="onCategoryChange($event as string)"
          />
        </UFormField>

        <div
          v-if="subcategoriesItems.length"
          class="grid gap-5 sm:grid-cols-2"
        >
          <UFormField label="Subcategoria">
            <USelect
              v-model="newSubcategoryId"
              :items="subcategoriesItems"
              placeholder="Todas"
              valueKey="value"
              labelKey="label"
              size="lg"
              class="w-full"
              @update:model-value="onSubcategoryChange($event as string)"
            />
          </UFormField>

          <UFormField
            v-if="brandsItems.length"
            label="Marca"
          >
            <USelect
              v-model="newBrandId"
              :items="brandsItems"
              placeholder="Todas"
              valueKey="value"
              labelKey="label"
              size="lg"
              class="w-full"
              @update:model-value="pushEvent(SELECT_BRAND, { brand_id: $event })"
            />
          </UFormField>
        </div>

        <UFormField label="Preço">
          <div class="flex gap-3">
            <UInput
              v-model="newMinPrice"
              placeholder="De"
              type="number"
              inputmode="numeric"
              size="lg"
              class="w-full"
              :ui="{ trailing: 'pointer-events-none' }"
            >
              <template #trailing>
                <span class="text-sm text-muted">kz</span>
              </template>
            </UInput>

            <UInput
              v-model="newMaxPrice"
              placeholder="Até"
              type="number"
              inputmode="numeric"
              size="lg"
              class="w-full"
              :ui="{ trailing: 'pointer-events-none' }"
            >
              <template #trailing>
                <span class="text-sm text-muted">kz</span>
              </template>
            </UInput>
          </div>
        </UFormField>

        <div
          v-if="attributeFields.length"
          class="border-t border-default pt-5"
        >
          <p class="text-base font-semibold text-highlighted">
            Características
          </p>

          <div class="mt-4 grid gap-5 sm:grid-cols-2">
            <template
              v-for="field in attributeFields"
              :key="field.key"
            >
              <label
                v-if="field.type === 'boolean'"
                class="flex items-center justify-between gap-3 self-end py-2 text-sm font-medium text-default"
              >
                {{ getAttributeFieldLabel(field) }}

                <USwitch v-model="newAttrs[field.key]" />
              </label>

              <UFormField
                v-else
                :label="getAttributeFieldLabel(field)"
              >
                <USelect
                  v-if="field.type === 'select'"
                  v-model="newAttrs[field.key]"
                  :items="field.options"
                  multiple
                  valueKey="value"
                  labelKey="label"
                  placeholder="Qualquer"
                  size="lg"
                  class="w-full"
                />

                <div
                  v-else
                  class="flex gap-3"
                >
                  <UInput
                    v-model="newAttrs[`${field.key}_min`]"
                    placeholder="De"
                    type="number"
                    inputmode="decimal"
                    size="lg"
                    class="w-full"
                  />

                  <UInput
                    v-model="newAttrs[`${field.key}_max`]"
                    placeholder="Até"
                    type="number"
                    inputmode="decimal"
                    size="lg"
                    class="w-full"
                  />
                </div>
              </UFormField>
            </template>
          </div>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="mx-auto flex w-full max-w-xl gap-2">
        <UButton
          label="Limpar"
          color="neutral"
          variant="outline"
          size="lg"
          @click="clearAllFilters"
        />

        <UButton
          label="Ver anúncios"
          size="lg"
          class="flex-1 justify-center"
          @click="updateFilters"
        />
      </div>
    </template>
  </UDrawer>
</template>
