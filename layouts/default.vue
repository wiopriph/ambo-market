<script setup lang="ts">
import { pt } from '@nuxt/ui/locale';
</script>

<template>
  <UApp :locale="pt">
    <AppHeader />

    <UMain>
      <div class="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
        <NuxtPage />
      </div>
    </UMain>

    <AppFooter />

    <AppBottomNav />

    <AppFeedbackModal />
  </UApp>
</template>
