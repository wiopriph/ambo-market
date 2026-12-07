<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';


defineProps<{
  categoryName: string;
  categoryRoute: RouteLocationRaw;
}>();
</script>

<template>
  <section class="space-y-3 rounded-xl border border-default p-8 text-center">
    <h1 class="text-xl font-semibold text-highlighted">
      Este anúncio já não está disponível
    </h1>

    <p class="text-sm text-muted">
      Foi removido ou expirou. Veja anúncios semelhantes abaixo ou explore a categoria.
    </p>

    <UButton
      :to="categoryRoute"
      color="primary"
      variant="soft"
      class="justify-center"
    >
      Ver {{ categoryName }}
    </UButton>
  </section>
</template>
