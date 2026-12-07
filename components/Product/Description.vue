<script setup lang="ts">
defineProps<{
  description: string | null;
  details: { label: string; value: string; icon: string }[];
}>();
</script>

<template>
  <div
    v-if="description || details.length"
    class="space-y-6"
  >
    <section
      v-if="details.length"
      class="border-t border-default pt-6"
    >
      <h2 class="text-base font-semibold text-highlighted">
        Detalhes
      </h2>

      <dl class="mt-2 grid gap-x-10 sm:grid-cols-2">
        <div
          v-for="item in details"
          :key="item.label"
          class="flex items-baseline justify-between gap-4 border-b border-default py-2.5 text-sm"
        >
          <dt
            class="shrink-0 text-muted"
            v-text="item.label"
          />

          <dd
            class="min-w-0 break-words text-right font-medium text-highlighted"
            v-text="item.value"
          />
        </div>
      </dl>
    </section>

    <section
      v-if="description"
      class="border-t border-default pt-6"
    >
      <h2 class="text-base font-semibold text-highlighted">
        Descrição
      </h2>

      <p
        class="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-default"
        v-text="description"
      />
    </section>
  </div>
</template>
