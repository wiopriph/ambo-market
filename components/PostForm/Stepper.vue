<script setup lang="ts">
const props = defineProps<{
  steps: string[];
  current: number;
}>();

const items = computed(() => props.steps.map((label, index) => ({
  label,
  barClass: props.current > index ? 'bg-primary' : 'bg-accented',
})));

const currentLabel = computed(() => props.steps[props.current - 1] ?? '');
const counter = computed(() => `Passo ${props.current} de ${props.steps.length}`);
</script>

<template>
  <div>
    <div class="flex items-baseline justify-between gap-3 text-sm">
      <span
        class="font-medium text-highlighted"
        v-text="currentLabel"
      />

      <span
        class="text-muted"
        v-text="counter"
      />
    </div>

    <div
      class="mt-2 flex gap-1.5"
      aria-hidden="true"
    >
      <span
        v-for="item in items"
        :key="item.label"
        class="h-1 flex-1 rounded-full transition-colors"
        :class="item.barClass"
      />
    </div>
  </div>
</template>
