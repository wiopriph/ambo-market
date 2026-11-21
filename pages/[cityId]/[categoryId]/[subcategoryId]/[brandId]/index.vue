<script setup lang="ts">
import { useListingPage } from '~/composables/useListingPage';


definePageMeta({
  middleware: [
    'validate-city',
    'validate-category',
    'validate-brand',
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
  cityId,
  categoryId,
  subcategoryId,
  brandId,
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
    @page-change="scrollToTopOnLoad"
  >
    <template #seoText>
      <SeoCategoryText
        :title="seo.h1"
        :cityId="cityId"
        :categoryId="categoryId ?? ''"
        :subcategoryId="subcategoryId"
        :brandId="brandId"
      />
    </template>
  </ListingView>
</template>
