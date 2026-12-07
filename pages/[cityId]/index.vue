<script setup lang="ts">
import { useListingPage } from '~/composables/useListingPage';


definePageMeta({
  middleware: [
    'validate-city',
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
  pills,
  breadcrumbs,
  cityId,
  scrollToTopOnLoad,
} = await useListingPage({ scope: 'city' });
</script>

<template>
  <ListingView
    :heading="seo.h1"
    :posts="posts"
    :page="page"
    :totalPages="totalPages"
    :isLoading="isLoading"
    :pills="pills"
    :breadcrumbs="breadcrumbs"
    pillsClass="mb-6"
    @page-change="scrollToTopOnLoad"
  >
    <template #seoText>
      <SeoHomeText :cityId="cityId" />
    </template>
  </ListingView>
</template>
