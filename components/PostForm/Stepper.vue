<script setup lang="ts">
const props = defineProps<{
  steps: string[];
  current: number;
}>();

const items = computed(() => props.steps.map((label, index) => ({
  label,
  number: index + 1,
  hasDivider: index > 0,
  badgeClass: props.current > index ? 'bg-primary text-inverted' : 'bg-elevated text-muted',
  labelClass: props.current === index + 1 ? 'font-medium text-highlighted' : 'text-muted',
})));
</script>

<template>
  <div class="flex items-center gap-2 rounded-2xl border border-default bg-default px-5 py-3">
    <template
      v-for="item in items"
      :key="item.label"
    >
      <div
        v-if="item.hasDivider"
        class="h-px flex-1 bg-accented"
      />

      <div class="flex items-center gap-1.5">
        <span
          class="flex size-6 items-center justify-center rounded-full text-xs font-semibold"
          :class="item.badgeClass"
          v-text="item.number"
        />

        <span
          class="text-xs"
          :class="item.labelClass"
          v-text="item.label"
        />
      </div>
    </template>
  </div>
</template>
