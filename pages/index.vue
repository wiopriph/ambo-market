<script setup lang="ts">
import { useListingPage } from '~/composables/useListingPage';


definePageMeta({
  middleware: 'set-filters-middleware',
});

const { organization, webSite } = useJsonLd();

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
} = await useListingPage({ scope: 'home', extraJsonLd: [organization(), webSite()] });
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
