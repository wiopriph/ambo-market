<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router';


interface BreadcrumbItem {
  title: string;
  to?: RouteLocationRaw;
}

interface Props {
  items: BreadcrumbItem[];
}

const props = defineProps<Props>();
const { breadcrumbList } = useJsonLd();

const breadcrumbItems = computed(() =>
  props.items.map(item => ({ label: item.title, to: item.to })),
);

// свой key: на странице уже есть скрипт с key "jsonld", одинаковые ключи затирают друг друга
const script = computed(() => [{
  key: 'jsonld-breadcrumbs',
  type: 'application/ld+json',
  innerHTML: JSON.stringify({ '@context': 'https://schema.org', ...breadcrumbList(props.items) }),
}]);

useHead({ script });
</script>

<template>
  <UBreadcrumb :items="breadcrumbItems" />
</template>
