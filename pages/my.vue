<script setup lang="ts">
import { useChatUnread } from '~/composables/useChatUnread';


definePageMeta({ middleware: 'auth' });

useHead({
  meta: [{ key: 'robots', name: 'robots', content: 'noindex, nofollow' }],
});

const { count: unreadCount, badgeText: unreadBadge } = useChatUnread();

const sections = [
  { label: 'Meus anúncios', icon: 'i-lucide-list', to: { name: 'my-ads' } },
  { label: 'Mensagens', icon: 'i-lucide-message-circle', to: { name: 'my-chats' }, hasBadge: true },
  { label: 'Favoritos', icon: 'i-lucide-heart', to: { name: 'my-favorites' } },
  { label: 'Configurações', icon: 'i-lucide-settings', to: { name: 'my-settings' } },
];
</script>

<template>
  <div class="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
    <!-- меню только на десктопе: на мобилке разделы стоят в нижней навигации -->
    <nav
      aria-label="Secções da conta"
      class="hidden lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-1 lg:self-start"
    >
      <NuxtLink
        v-for="section in sections"
        :key="section.label"
        :to="section.to"
        class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-highlighted"
        activeClass="bg-elevated text-highlighted"
      >
        <UIcon
          :name="section.icon"
          class="size-4.5 shrink-0"
        />

        <span class="flex-1">{{ section.label }}</span>

        <span
          v-if="section.hasBadge && unreadCount"
          class="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-inverted"
          v-text="unreadBadge"
        />
      </NuxtLink>
    </nav>

    <NuxtPage />
  </div>
</template>
