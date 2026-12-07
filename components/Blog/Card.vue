<script setup lang="ts">
defineProps<{
  path: string;
  title?: string | null;
  description?: string | null;
  image?: string | null;
}>();
</script>

<template>
  <NuxtLink
    :to="path"
    class="group flex flex-col overflow-hidden rounded-xl border border-default bg-default transition-colors hover:border-accented"
  >
    <div class="aspect-[16/9] overflow-hidden bg-elevated">
      <img
        v-if="image"
        :src="image"
        :alt="title ?? ''"
        class="size-full object-cover transition-opacity group-hover:opacity-90"
        loading="lazy"
        sizes="sm:100vw md:50vw lg:420px"
      >

      <div
        v-else
        class="flex size-full items-center justify-center"
      >
        <UIcon
          name="i-lucide-newspaper"
          class="size-8 text-dimmed"
        />
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-1.5 p-4">
      <p
        class="line-clamp-2 text-base font-semibold leading-snug text-highlighted"
        v-text="title"
      />

      <p
        class="line-clamp-2 text-sm leading-relaxed text-muted"
        v-text="description"
      />
    </div>
  </NuxtLink>
</template>
