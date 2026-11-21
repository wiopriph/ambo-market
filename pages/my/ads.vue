<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { useUser } from '~/composables/useUser';


useHead({ title: 'Meus anúncios - Ambo Market' });

const route = useRoute();
const { uid } = useUser();
const api = useApi();

const STATUSES = ['open', 'closed'] as const;

const currentStatus = computed(() => {
  const status = route.query.status as string;

  return STATUSES.includes(status as typeof STATUSES[number]) ? status : 'all';
});

const { data: posts, status: fetchStatus } = await useAsyncData(
  () => `my-posts-${currentStatus.value}`,
  async () => uid.value ?
    api.users.getPosts(uid.value, currentStatus.value === 'all' ? undefined : currentStatus.value) :
    [],
  { watch: [uid, currentStatus] },
);

const isLoading = computed(() => fetchStatus.value === 'pending');

const EMPTY_TEXTS: Record<string, string> = {
  all: 'Ainda não há anúncios.',
  open: 'Nenhum anúncio ativo.',
  closed: 'Nenhum anúncio vendido.',
};

const TABS = [
  { label: 'Todos', status: 'all' },
  { label: 'Ativo', status: 'open' },
  { label: 'Vendido', status: 'closed' },
];

const tabs = computed(() => TABS.map(tab => ({
  label: tab.label,
  to: { name: 'my-ads', query: tab.status === 'all' ? {} : { status: tab.status } },
  isActive: tab.status === currentStatus.value,
})));

const emptyText = computed(() => EMPTY_TEXTS[currentStatus.value] ?? EMPTY_TEXTS.all);
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-lg font-bold text-highlighted">
        Meus anúncios
      </h1>

      <UButton
        label="Criar anúncio"
        icon="i-lucide-plus"
        color="primary"
        size="sm"
        :to="{ name: 'product-create' }"
      />
    </div>

    <div class="grid grid-cols-3 gap-1 rounded-xl bg-elevated p-1">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.label"
        v-slot="{ href, navigate }"
        :to="tab.to"
        custom
      >
        <a
          :href="href"
          class="flex items-center justify-center rounded-lg py-2 text-sm font-medium transition-colors"
          :class="tab.isActive ? 'bg-default shadow-sm text-highlighted' : 'text-muted hover:text-highlighted'"
          @click="navigate"
        >
          {{ tab.label }}
        </a>
      </NuxtLink>
    </div>

    <ProductList
      :list="(posts as any)"
      :isLoading="isLoading"
      :emptyText="emptyText"
    />
  </div>
</template>
