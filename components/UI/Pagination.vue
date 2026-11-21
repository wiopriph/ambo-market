<script setup lang="ts">
import { buildCanonicalUrl } from '~/utils/canonicalUrl';


const props = withDefaults(defineProps<{
  page: number;
  total: number;
  itemsPerPage: number;
  size?: 'sm' | 'md';
}>(), {
  size: 'md',
});

const emit = defineEmits<{
  change: [page: number];
}>();

const route = useRoute();
const config = useRuntimeConfig();
const appConfig = useAppConfig();

const pageCount = computed(() => Math.max(Math.ceil(props.total / props.itemsPerPage), 1));

// Страницы отдаются ссылками, а не кнопками: поисковик и пользователь без JS
// могут перейти на вторую страницу. Первая страница идёт без ?page=1.
const getPageLink = (pageNumber: number) => ({
  path: route.path,
  query: { ...route.query, page: pageNumber > 1 ? pageNumber : undefined },
});

const hasPrevPage = computed(() => props.page > 1);
const hasNextPage = computed(() => props.page < pageCount.value);

const firstPageLink = computed(() => (hasPrevPage.value ? getPageLink(1) : undefined));
const prevPageLink = computed(() => (hasPrevPage.value ? getPageLink(props.page - 1) : undefined));
const nextPageLink = computed(() => (hasNextPage.value ? getPageLink(props.page + 1) : undefined));
const lastPageLink = computed(() => (hasNextPage.value ? getPageLink(pageCount.value) : undefined));

const getPageUrl = (pageNumber: number) => buildCanonicalUrl(config.public.appBaseUrl, route.path, pageNumber);

useHead({
  link: computed(() => [
    ...(hasPrevPage.value ? [{ key: 'pagination-prev', rel: 'prev', href: getPageUrl(props.page - 1) }] : []),
    ...(hasNextPage.value ? [{ key: 'pagination-next', rel: 'next', href: getPageUrl(props.page + 1) }] : []),
  ]),
});
</script>

<template>
  <!-- слоты нужны ради подписей: встроенные aria-label компонента английские -->
  <UPagination
    :page="page"
    :total="total"
    :itemsPerPage="itemsPerPage"
    :size="size"
    :to="getPageLink"
    @update:page="emit('change', $event)"
  >
    <template #first>
      <UButton
        color="neutral"
        variant="outline"
        :size="size"
        :icon="appConfig.ui.icons.chevronDoubleLeft"
        :to="firstPageLink"
        aria-label="Primeira página"
      />
    </template>

    <template #prev>
      <UButton
        color="neutral"
        variant="outline"
        :size="size"
        :icon="appConfig.ui.icons.chevronLeft"
        :to="prevPageLink"
        aria-label="Página anterior"
      />
    </template>

    <template #item="{ item }">
      <UButton
        :color="page === item.value ? 'primary' : 'neutral'"
        :variant="page === item.value ? 'solid' : 'outline'"
        :size="size"
        :label="String(item.value)"
        :to="getPageLink(item.value)"
        :aria-label="`Página ${item.value}`"
        :aria-current="page === item.value ? 'page' : undefined"
        square
      />
    </template>

    <template #next>
      <UButton
        color="neutral"
        variant="outline"
        :size="size"
        :icon="appConfig.ui.icons.chevronRight"
        :to="nextPageLink"
        aria-label="Página seguinte"
      />
    </template>

    <template #last>
      <UButton
        color="neutral"
        variant="outline"
        :size="size"
        :icon="appConfig.ui.icons.chevronDoubleRight"
        :to="lastPageLink"
        aria-label="Última página"
      />
    </template>
  </UPagination>
</template>
