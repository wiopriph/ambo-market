<script setup lang="ts">
import { useListingPage } from '~/composables/useListingPage';


definePageMeta({
  middleware: [
    'validate-city',
    'validate-category',
    'set-city-middleware',
    'set-filters-middleware',
  ],
});

const {
  seo,
  posts,
  page,
  totalPages,
  isLoading,
  breadcrumbs,
  pills,
  cityId,
  categoryId,
  scrollToTopOnLoad,
} = await useListingPage({ scope: 'catalog' });

const topPostTitles = computed(() => posts.value.slice(0, 3).flatMap(post => post.title ?? []));
</script>

<template>
  <ListingView
    :heading="seo.h1"
    :posts="posts"
    :page="page"
    :totalPages="totalPages"
    :isLoading="isLoading"
    :breadcrumbs="breadcrumbs"
    :pills="pills"
    @page-change="scrollToTopOnLoad"
  >
    <template #seoText>
      <SeoCategoryText
        :title="seo.h1"
        :cityId="cityId"
        :categoryId="categoryId ?? ''"
        :productList="topPostTitles"
      />
    </template>
  </ListingView>
</template>
