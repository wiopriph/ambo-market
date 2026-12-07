<script setup lang="ts">
import { CATEGORIES } from '~/constants/categories';


// бренды: короткий список - чипы в один тап, длинный - селект с поиском
const MAX_BRAND_CHIPS = 12;

const BRAND_CHIP_CLASS = {
  selected: 'border-inverted bg-inverted font-medium text-inverted',
  idle: 'border-default text-default hover:border-accented',
};

const props = defineProps<{
  categoryId: string;
  subcategoryId: string;
  brandId: string;
  errors: Partial<Record<'category' | 'subcategory' | 'brand', string>>;
}>();

const emit = defineEmits<{
  selectCategory: [categoryId: string];
  selectSubcategory: [subcategoryId: string];
  selectBrand: [brandId: string];
  resetCategory: [];
  resetSubcategory: [];
}>();

const currentCategory = computed(() => CATEGORIES.find(category => category.id === props.categoryId));
const subcategories = computed(() => currentCategory.value?.subcategories ?? []);
const currentSubcategory = computed(() =>
  subcategories.value.find(subcategory => subcategory.id === props.subcategoryId) ?? null);

const brandsItems = computed(() =>
  (currentSubcategory.value?.brands ?? []).map(brand => ({ value: brand.id, label: brand.name })));

const hasBrandChips = computed(() => brandsItems.value.length > 0 && brandsItems.value.length <= MAX_BRAND_CHIPS);

const getBrandChipClass = (brandValue: string) =>
  (props.brandId === brandValue ? BRAND_CHIP_CLASS.selected : BRAND_CHIP_CLASS.idle);
</script>

<template>
  <div class="space-y-6">
    <div>
      <p class="text-base font-semibold text-highlighted">
        O que está a vender?
      </p>

      <p
        v-if="errors.category"
        class="mt-1 text-sm text-error"
        v-text="errors.category"
      />

      <div
        v-if="currentCategory"
        class="mt-3 flex items-center gap-2.5 rounded-xl border border-default bg-elevated/50 py-2 pl-3.5 pr-2 text-sm font-medium text-highlighted"
      >
        <UIcon
          :name="currentCategory.icon"
          class="size-5 shrink-0 text-muted"
        />

        <span
          class="min-w-0 flex-1 truncate"
          v-text="currentCategory.name"
        />

        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          size="xs"
          label="Alterar"
          @click="emit('resetCategory')"
        />
      </div>

      <div
        v-else
        class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        <button
          v-for="categoryOption in CATEGORIES"
          :key="categoryOption.id"
          type="button"
          class="flex items-center gap-2.5 rounded-xl border border-default px-3.5 py-3 text-left text-sm text-default transition-colors hover:border-accented hover:bg-elevated/50"
          @click="emit('selectCategory', categoryOption.id)"
        >
          <UIcon
            :name="categoryOption.icon"
            class="size-5 shrink-0 text-muted"
          />

          <span
            class="leading-snug"
            v-text="categoryOption.name"
          />
        </button>
      </div>
    </div>

    <div v-if="subcategories.length">
      <p class="text-base font-semibold text-highlighted">
        Subcategoria
      </p>

      <p
        v-if="errors.subcategory"
        class="mt-1 text-sm text-error"
        v-text="errors.subcategory"
      />

      <div
        v-if="currentSubcategory"
        class="mt-3 flex items-center gap-2.5 rounded-xl border border-default bg-elevated/50 py-2 pl-3.5 pr-2 text-sm font-medium text-highlighted"
      >
        <UIcon
          v-if="currentSubcategory.icon"
          :name="currentSubcategory.icon"
          class="size-5 shrink-0 text-muted"
        />

        <span
          class="min-w-0 flex-1 truncate"
          v-text="currentSubcategory.name"
        />

        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          size="xs"
          label="Alterar"
          @click="emit('resetSubcategory')"
        />
      </div>

      <div
        v-else
        class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        <button
          v-for="subcategoryOption in subcategories"
          :key="subcategoryOption.id"
          type="button"
          class="flex items-center gap-2.5 rounded-xl border border-default px-3.5 py-3 text-left text-sm text-default transition-colors hover:border-accented hover:bg-elevated/50"
          @click="emit('selectSubcategory', subcategoryOption.id)"
        >
          <UIcon
            v-if="subcategoryOption.icon"
            :name="subcategoryOption.icon"
            class="size-5 shrink-0 text-muted"
          />

          <span
            class="leading-snug"
            v-text="subcategoryOption.name"
          />
        </button>
      </div>
    </div>

    <div v-if="brandsItems.length">
      <p class="text-base font-semibold text-highlighted">
        Marca
      </p>

      <p
        v-if="errors.brand"
        class="mt-1 text-sm text-error"
        v-text="errors.brand"
      />

      <div
        v-if="hasBrandChips"
        class="mt-3 flex flex-wrap gap-2"
      >
        <button
          v-for="brandOption in brandsItems"
          :key="brandOption.value"
          type="button"
          class="rounded-full border px-3.5 py-1.5 text-sm transition-colors"
          :class="getBrandChipClass(brandOption.value)"
          @click="emit('selectBrand', brandOption.value)"
        >
          {{ brandOption.label }}
        </button>
      </div>

      <USelectMenu
        v-else
        :modelValue="brandId"
        :items="brandsItems"
        valueKey="value"
        placeholder="Procurar marca..."
        size="lg"
        class="mt-3 w-full"
        @update:model-value="emit('selectBrand', $event)"
      />
    </div>
  </div>
</template>
