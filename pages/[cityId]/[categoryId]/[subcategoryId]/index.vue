<script setup lang="ts">
import { useListingPage } from '~/composables/useListingPage';


definePageMeta({
  middleware: [
    'validate-city',
    'validate-category',
    'validate-subcategory',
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
  subcategoryId,
  scrollToTopOnLoad,
} = await useListingPage({ scope: 'catalog' });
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
        :subcategoryId="subcategoryId"
      />
    </template>
  </ListingView>
</template>
