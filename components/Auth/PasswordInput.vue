<script setup lang="ts">
const password = defineModel<string>({ required: true });

defineProps<{
  autocomplete: 'current-password' | 'new-password';
}>();

const isVisible = ref(false);

const toggleVisibility = () => {
  isVisible.value = !isVisible.value;
};
</script>

<template>
  <UInput
    v-model="password"
    :type="isVisible ? 'text' : 'password'"
    :autocomplete="autocomplete"
    size="lg"
    class="w-full"
    :ui="{ trailing: 'pe-1' }"
  >
    <template #trailing>
      <UButton
        type="button"
        color="neutral"
        variant="link"
        size="sm"
        :icon="isVisible ? 'i-lucide-eye-off' : 'i-lucide-eye'"
        :aria-label="isVisible ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'"
        :aria-pressed="isVisible"
        @click="toggleVisibility"
      />
    </template>
  </UInput>
</template>
