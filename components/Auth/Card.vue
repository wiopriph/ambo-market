<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<template>
  <div class="mx-auto w-full max-w-sm sm:py-6">
    <div class="sm:rounded-2xl sm:border sm:border-default sm:bg-default sm:p-8">
      <header class="mb-6 text-center">
        <h1
          class="text-2xl font-bold tracking-tight text-highlighted"
          v-text="title"
        />

        <p
          v-if="description"
          class="mt-1.5 text-sm text-muted"
          v-text="description"
        />
      </header>

      <slot />
    </div>

    <div
      v-if="$slots.footer"
      class="mt-5 text-center text-xs leading-relaxed text-muted"
    >
      <slot name="footer" />
    </div>
  </div>
</template>
