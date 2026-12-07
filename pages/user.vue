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

const activeCount = computed(() => (allPosts.value ?? []).filter(post => post.status === 'open').length);

const metaLine = computed(() => [
  memberSince.value ? `Membro desde ${memberSince.value}` : '',
  activeCount.value === 1 ? '1 anúncio ativo' : `${activeCount.value} anúncios ativos`,
].filter(Boolean).join(' · '));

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
    // без фото og:image не ставим - сработает глобальный дефолт из plugins/seo.ts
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
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <!-- с реферером Google отвечает на фото профиля 429 -->
      <UAvatar
        v-bind="userAvatar"
        referrerpolicy="no-referrer"
        size="3xl"
        class="shrink-0"
      />

      <div class="min-w-0 flex-1">
        <h1
          class="truncate text-xl font-semibold text-highlighted sm:text-2xl"
          v-text="userName"
        />

        <p
          class="mt-0.5 text-sm text-muted"
          v-text="metaLine"
        />
      </div>

      <UButton
        v-if="isCurrentUser"
        :to="{ name: 'my-settings' }"
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-settings"
        aria-label="Definições"
        class="shrink-0"
      >
        <span class="hidden sm:inline">Definições</span>
      </UButton>
    </div>

    <NuxtPage />
  </div>
</template>
