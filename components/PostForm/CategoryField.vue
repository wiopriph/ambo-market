<script setup lang="ts">
import { CATEGORIES } from '~/constants/categories';


// длинный список брендов без поиска на телефоне не пролистать
const MIN_BRANDS_FOR_SEARCH = 12;

type Level = 'category' | 'subcategory' | 'brand';

type Option = {
  id: string;
  name: string;
  icon?: string;
};

const LEVEL_TITLES: Record<Level, string> = {
  category: 'Categoria',
  subcategory: 'Subcategoria',
  brand: 'Marca',
};

const props = defineProps<{
  categoryId: string;
  subcategoryId: string;
  brandId: string;
  error?: string;
}>();

const emit = defineEmits<{
  select: [selection: { categoryId: string; subcategoryId: string; brandId: string }];
}>();

const isOpen = ref(false);
const level = ref<Level>('category');
const brandQuery = ref('');

// выбор внутри шторки: в форму уходит только целиком, после последнего уровня
const pendingCategoryId = ref('');
const pendingSubcategoryId = ref('');

const findCategory = (categoryId: string) => CATEGORIES.find(category => category.id === categoryId);

const findSubcategory = (categoryId: string, subcategoryId: string) =>
  findCategory(categoryId)?.subcategories?.find(subcategory => subcategory.id === subcategoryId);

const pendingCategory = computed(() => findCategory(pendingCategoryId.value));
const pendingSubcategory = computed(() => findSubcategory(pendingCategoryId.value, pendingSubcategoryId.value));

const selectedPath = computed(() => {
  const subcategory = findSubcategory(props.categoryId, props.subcategoryId);

  return [
    findCategory(props.categoryId)?.name,
    subcategory?.name,
    subcategory?.brands?.find(brand => brand.id === props.brandId)?.name,
  ].filter(Boolean).join(' · ');
});

const selectedIcon = computed(() => findCategory(props.categoryId)?.icon ?? 'i-lucide-layout-grid');

const levelTitle = computed(() => LEVEL_TITLES[level.value]);
const hasBackButton = computed(() => level.value !== 'category');
// бренд - последний уровень, стрелка "дальше" там обманывала бы
const hasNextLevel = computed(() => level.value !== 'brand');

const brands = computed(() => pendingSubcategory.value?.brands ?? []);
const hasBrandSearch = computed(() => level.value === 'brand' && brands.value.length > MIN_BRANDS_FOR_SEARCH);

const options = computed<Option[]>(() => {
  if (level.value === 'category') {
    return CATEGORIES;
  }

  if (level.value === 'subcategory') {
    return pendingCategory.value?.subcategories ?? [];
  }

  const query = brandQuery.value.trim().toLowerCase();

  return query ? brands.value.filter(brand => brand.name.toLowerCase().includes(query)) : brands.value;
});

const openPicker = () => {
  level.value = 'category';
  pendingCategoryId.value = '';
  pendingSubcategoryId.value = '';
  brandQuery.value = '';
  isOpen.value = true;
};

const closePicker = () => {
  isOpen.value = false;
};

const finish = (brandId: string) => {
  emit('select', {
    categoryId: pendingCategoryId.value,
    subcategoryId: pendingSubcategoryId.value,
    brandId,
  });

  closePicker();
};

const goBack = () => {
  brandQuery.value = '';
  level.value = level.value === 'brand' ? 'subcategory' : 'category';
};

const selectOption = (optionId: string) => {
  if (level.value === 'category') {
    pendingCategoryId.value = optionId;
    pendingSubcategoryId.value = '';

    if (pendingCategory.value?.subcategories?.length) {
      level.value = 'subcategory';
    } else {
      finish('');
    }

    return;
  }

  if (level.value === 'subcategory') {
    pendingSubcategoryId.value = optionId;

    if (brands.value.length) {
      level.value = 'brand';
    } else {
      finish('');
    }

    return;
  }

  finish(optionId);
};
</script>

<template>
  <div>
    <p class="text-sm font-medium text-default">
      Categoria <span class="text-error">*</span>
    </p>

    <button
      type="button"
      class="mt-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm ring ring-inset transition-colors hover:bg-elevated/50"
      :class="error ? 'ring-error' : 'ring-accented'"
      @click="openPicker"
    >
      <!-- key: при смене name на том же элементе в css-режиме оставалась прежняя иконка -->
      <UIcon
        :key="selectedIcon"
        :name="selectedIcon"
        class="size-5 shrink-0 text-muted"
      />

      <span
        v-if="selectedPath"
        class="min-w-0 flex-1 truncate text-highlighted"
        v-text="selectedPath"
      />

      <span
        v-else
        class="min-w-0 flex-1 truncate text-dimmed"
      >
        Escolher categoria
      </span>

      <UIcon
        name="i-lucide-chevron-right"
        class="size-4 shrink-0 text-muted"
      />
    </button>

    <p
      v-if="error"
      class="mt-2 text-sm text-error"
      v-text="error"
    />

    <UDrawer
      v-model:open="isOpen"
      direction="bottom"
      :title="levelTitle"
      description="Escolha a categoria do anúncio"
      :ui="{ description: 'sr-only' }"
    >
      <template #header>
        <div class="mx-auto flex w-full max-w-xl items-center gap-1">
          <UButton
            v-if="hasBackButton"
            type="button"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Voltar"
            @click="goBack"
          />

          <span
            class="flex-1 font-semibold text-highlighted"
            v-text="levelTitle"
          />

          <UButton
            type="button"
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Fechar"
            @click="closePicker"
          />
        </div>
      </template>

      <template #body>
        <div class="mx-auto w-full max-w-xl">
          <UInput
            v-if="hasBrandSearch"
            v-model="brandQuery"
            icon="i-lucide-search"
            placeholder="Procurar marca..."
            size="lg"
            class="mb-2 w-full"
          />

          <ul class="max-h-[60vh] overflow-y-auto">
            <li
              v-for="option in options"
              :key="option.id"
            >
              <button
                type="button"
                class="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left text-sm text-default transition-colors hover:bg-elevated"
                @click="selectOption(option.id)"
              >
                <UIcon
                  v-if="option.icon"
                  :name="option.icon"
                  class="size-5 shrink-0 text-muted"
                />

                <span
                  class="min-w-0 flex-1"
                  v-text="option.name"
                />

                <UIcon
                  v-if="hasNextLevel"
                  name="i-lucide-chevron-right"
                  class="size-4 shrink-0 text-dimmed"
                />
              </button>
            </li>
          </ul>

          <p
            v-if="!options.length"
            class="py-6 text-center text-sm text-muted"
          >
            Nada encontrado
          </p>
        </div>
      </template>
    </UDrawer>
  </div>
</template>
