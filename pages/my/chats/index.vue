<script setup lang="ts">
import { useApi } from '~/composables/useApi';
import { CLICK_CHAT_ITEM } from '~/constants/analytics-events';


useHead({ title: 'Mensagens - Ambo Market' });

const { pushEvent } = useAnalyticsEvent();

const api = useApi();

const { data, status } = await useAsyncData('my-chats', () => api.chats.list());

const chats = computed(() => data.value?.chats ?? []);
const isLoading = computed(() => status.value === 'pending');

const formatTime = (iso: string) => {
  const date = new Date(iso);
  const now = new Date();
  const isSameDay = date.toDateString() === now.toDateString();

  return isSameDay ?
    date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) :
    date.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
};
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
      Mensagens
    </h1>

    <div
      v-if="isLoading"
      class="space-y-2"
    >
      <USkeleton
        v-for="n in 3"
        :key="n"
        class="h-20 w-full rounded-lg"
      />
    </div>

    <UEmpty
      v-else-if="!chats.length"
      icon="i-lucide-message-circle"
      title="Ainda não tem conversas"
      description="Toque em &quot;Mensagem&quot; num anúncio para falar com o vendedor."
      class="mx-auto mt-5 max-w-md"
    />

    <div
      v-else
      class="divide-y divide-default"
    >
      <NuxtLink
        v-for="chat in chats"
        :key="chat.id"
        :to="{ name: 'my-chats-chatId', params: { chatId: chat.id } }"
        class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-elevated/60"
        @click="pushEvent(CLICK_CHAT_ITEM, { 'chat_id': chat.id })"
      >
        <!-- ведущая картинка - товар: по нему разговор узнаётся быстрее, чем по аватару -->
        <img
          v-if="chat.post?.preview"
          :src="chat.post.preview"
          :alt="chat.post.title || ''"
          class="size-14 shrink-0 rounded-lg object-cover"
        >

        <span
          v-else
          class="flex size-14 shrink-0 items-center justify-center rounded-lg bg-elevated text-muted"
        >
          <UIcon
            name="i-lucide-image-off"
            class="size-5"
          />
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex items-baseline justify-between gap-2">
            <p
              class="truncate text-sm font-semibold text-highlighted"
              v-text="chat.peer.name || 'Utilizador'"
            />

            <span
              v-if="chat.lastMessage"
              class="shrink-0 text-xs"
              :class="chat.unreadCount ? 'font-medium text-primary' : 'text-muted'"
              v-text="formatTime(chat.lastMessage.createdAt)"
            />
          </div>

          <p
            class="truncate text-xs text-muted"
            v-text="chat.post?.title || 'Anúncio removido'"
          />

          <div class="mt-0.5 flex items-center gap-2">
            <p
              v-if="chat.lastMessage"
              class="min-w-0 flex-1 truncate text-sm"
              :class="chat.unreadCount ? 'font-medium text-highlighted' : 'text-muted'"
            >
              <span
                v-if="chat.lastMessage.isMine"
                class="text-dimmed"
              >Eu: </span>{{ chat.lastMessage.body }}
            </p>

            <span
              v-if="chat.unreadCount"
              class="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-inverted"
              v-text="chat.unreadCount"
            />
          </div>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
