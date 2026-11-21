<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { useUser } from '~/composables/useUser';
import { getApiErrorStatus } from '~/utils/apiError';
import { formatFullDate } from '~/utils/formatDate';


const route = useRoute();
const api = useApi();

const userId = computed(() => String(route.params.userId));

const { data: user, error: userError } = await useAsyncData(
  () => `user-${userId.value}`,
  async () => {
    try {
      return await api.users.getById(userId.value);
    } catch (fetchError) {
      const isNotFound = getApiErrorStatus(fetchError) === 404;

      throw createError({
        statusCode: isNotFound ? 404 : 500,
        statusMessage: isNotFound ? 'Not found' : 'Failed to load user data',
        fatal: true,
      });
    }
  },
  { watch: [userId] },
);

if (userError?.value) {
  throw createError(userError.value);
}

const { data: allPosts } = await useAsyncData(
  () => `user-posts-all-${userId.value}`,
  () => api.users.getPosts(userId.value),
  { watch: [userId] },
);

const { uid } = useUser();

const isCurrentUser = computed(() => !!uid.value && uid.value === userId.value);

const userName = computed(() => user.value?.name || `User_${userId.value.slice(0, 4)}`);

const userAvatar = computed(() => ({
  src: user.value?.avatarUrl ?? undefined,
  alt: userName.value,
  text: userName.value.slice(0, 2).toUpperCase(),
}));

const memberSince = computed(() => user.value?.createdAt ?
  formatFullDate(user.value.createdAt, 'pt') :
  '');

const stats = computed(() => {
  const list = allPosts.value ?? [];

  return {
    total: list.length,
    active: list.filter(post => post.status === 'open').length,
    sold: list.filter(post => post.status === 'closed').length,
  };
});

const title = computed(() => `${userName.value} – Ambo Market`);
const description = computed(() => `Veja o perfil e anúncios de ${userName.value} no Ambo Market.`);

useHead({
  title: title.value,
  meta: [
    { key: 'description', name: 'description', content: description.value },
    { key: 'og:type', property: 'og:type', content: 'profile' },
    { key: 'og:title', property: 'og:title', content: title.value },
    { key: 'og:description', property: 'og:description', content: description.value },
    { key: 'twitter:card', name: 'twitter:card', content: 'summary' },
    { key: 'twitter:title', property: 'twitter:title', content: title.value },
    { key: 'twitter:description', property: 'twitter:description', content: description.value },
    // без фото og:image не ставим — сработает глобальный дефолт из plugins/seo.ts
    ...(user.value?.avatarUrl ?
      [
        { key: 'og:image', property: 'og:image', content: user.value.avatarUrl },
        { key: 'twitter:image', property: 'twitter:image', content: user.value.avatarUrl },
      ] :
      []),
  ],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      dateCreated: user.value?.createdAt,
      mainEntity: {
        '@type': 'Person',
        identifier: userId.value,
        name: userName.value,
        image: user.value?.avatarUrl,
      },
    }),
  }],
});
</script>

<template>
  <div class="space-y-5">
    <div class="rounded-2xl border border-default bg-default p-5 space-y-5">
      <div class="flex items-start gap-4">
        <UAvatar
          v-bind="userAvatar"
          size="2xl"
          class="shrink-0 ring-2 ring-default"
        />

        <div class="min-w-0 flex-1 pt-0.5">
          <h1
            class="truncate text-lg font-bold text-highlighted leading-tight"
            v-text="userName"
          />

          <p
            v-if="memberSince"
            class="mt-0.5 text-xs text-muted"
          >
            Membro desde {{ memberSince }}
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <UButton
            v-if="isCurrentUser"
            icon="i-lucide-settings"
            color="neutral"
            variant="ghost"
            size="sm"
            :to="{ name: 'my-settings' }"
            aria-label="Configurações"
          />
        </div>
      </div>

      <div class="grid grid-cols-3 divide-x divide-default rounded-xl border border-default overflow-hidden">
        <div class="flex flex-col items-center py-3 px-2">
          <span
            class="text-xl font-bold text-highlighted"
            v-text="stats.total"
          />

          <span class="mt-0.5 text-xs text-muted">Total</span>
        </div>

        <div class="flex flex-col items-center py-3 px-2">
          <span
            class="text-xl font-bold text-success"
            v-text="stats.active"
          />

          <span class="mt-0.5 text-xs text-muted">Ativo</span>
        </div>

        <div class="flex flex-col items-center py-3 px-2">
          <span
            class="text-xl font-bold text-highlighted"
            v-text="stats.sold"
          />

          <span class="mt-0.5 text-xs text-muted">Vendido</span>
        </div>
      </div>

      <UButton
        v-if="isCurrentUser"
        label="Criar anúncio"
        icon="i-lucide-plus"
        color="primary"
        size="lg"
        block
        :to="{ name: 'product-create' }"
      />
    </div>

    <NuxtPage />
  </div>
</template>
