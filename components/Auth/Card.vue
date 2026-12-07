<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<template>
  <div class="mx-auto w-full max-w-sm sm:py-8">
    <header class="mb-6">
      <h1
        class="text-xl font-semibold text-highlighted sm:text-2xl"
        v-text="title"
      />

      <p
        v-if="description"
        class="mt-1 text-sm text-muted"
        v-text="description"
      />
    </header>

    <slot />

    <div
      v-if="$slots.footer"
      class="mt-6 text-xs leading-relaxed text-muted"
    >
      <slot name="footer" />
    </div>
  </div>
</template>
