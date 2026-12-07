<script setup lang="ts">
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useApi } from '~/composables/useApi';
import { useChatUnread } from '~/composables/useChatUnread';
import { useUser } from '~/composables/useUser';
import type { ChatMessage } from '~/types/chat';
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/apiError';
import { getPostCardRoute } from '~/utils/getPostRoute';
import { getNameInitial } from '~/utils/nameInitial';
import formatCurrency from '~/utils/formatCurrency';
import { POST_STATUSES } from '~/constants/post-statuses';


useHead({ title: 'Conversa - Ambo Market' });

const route = useRoute();
const toast = useToast();
const { uid } = useUser();
const { refresh: refreshUnread } = useChatUnread();
const api = useApi();

const chatId = String(route.params.chatId);

const { data, error } = await useAsyncData(`chat-${chatId}`, () => api.chats.getById(chatId));

if (error.value || !data.value) {
  throw createError({
    statusCode: getApiErrorStatus(error.value) ?? 404,
    statusMessage: 'Conversa não encontrada',
    fatal: true,
  });
}

const peer = computed(() => data.value!.peer);
const peerInitial = computed(() => getNameInitial(peer.value.name));
const post = computed(() => data.value!.post);

const messages = ref<ChatMessage[]>([...data.value.messages]);

const postRoute = computed(() => post.value?.categoryId ? getPostCardRoute(post.value) : null);

const scrollArea = ref<HTMLElement | null>(null);

const scrollToBottom = () => {
  nextTick(() => {
    scrollArea.value?.scrollTo({ top: scrollArea.value.scrollHeight });
  });
};

const appendMessage = (message: ChatMessage) => {
  if (messages.value.some(existing => existing.id === message.id)) {
    return;
  }

  messages.value.push(message);
  scrollToBottom();
};

const markRead = () => {
  api.chats.markRead(chatId)
    .then(() => refreshUnread())
    .catch(() => {});
};

const supabase = useSupabaseClient();

let channel: RealtimeChannel | null = null;

onMounted(() => {
  scrollToBottom();

  if (messages.value.some(message => !message.isMine && !message.readAt)) {
    markRead();
  }

  channel = supabase
    .channel(`chat-${chatId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
      (payload) => {
        const row = payload.new as {
          id: string;
          'sender_id': string;
          body: string;
          'created_at': string;
          'read_at': string | null;
        };

        const isMine = row.sender_id === uid.value;

        appendMessage({
          id: row.id,
          body: row.body,
          createdAt: row.created_at,
          isMine,
          readAt: row.read_at,
        });

        if (!isMine) {
          markRead();
        }
      },
    )
    .subscribe();
});

onUnmounted(() => {
  if (channel) {
    supabase.removeChannel(channel);
  }
});

const draft = ref('');
const isSending = ref(false);

const send = async () => {
  const text = draft.value.trim();

  if (!text || isSending.value) {
    return;
  }

  isSending.value = true;

  try {
    const message = await api.chats.sendMessage(chatId, text);

    draft.value = '';
    appendMessage(message);
  } catch (sendError) {
    toast.add({
      title: getApiErrorMessage(sendError, 'Não foi possível enviar a mensagem'),
      color: 'error',
    });
  } finally {
    isSending.value = false;
  }
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

const DAY_MS = 24 * 60 * 60 * 1000;

const formatDay = (iso: string) => {
  const date = new Date(iso);
  const today = new Date();

  if (date.toDateString() === today.toDateString()) {
    return 'Hoje';
  }

  if (date.toDateString() === new Date(today.getTime() - DAY_MS).toDateString()) {
    return 'Ontem';
  }

  return date.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });
};

// подпись дня ставится перед первым сообщением каждого дня
const messageRows = computed(() => messages.value.map((message, index) => {
  const previous = messages.value[index - 1];
  const day = new Date(message.createdAt).toDateString();
  const isNewDay = !previous || new Date(previous.createdAt).toDateString() !== day;

  return { message, dayLabel: isNewDay ? formatDay(message.createdAt) : '' };
}));

const postPrice = computed(() => (post.value?.price ? formatCurrency(post.value.price) : ''));
const isPostClosed = computed(() => !!post.value && post.value.status !== POST_STATUSES.OPEN);

// готовые вопросы для первого сообщения: подставляются в поле, отправляет человек сам
const QUICK_REPLIES = ['Ainda está disponível?', 'O preço é negociável?', 'Onde posso ver?'];

const fillDraft = (reply: string) => {
  draft.value = reply;
};
</script>

<template>
  <div class="fixed inset-x-0 top-0 z-40 flex h-dvh flex-col bg-default md:static md:z-auto md:h-[calc(100dvh-11rem)] md:min-h-[480px] md:overflow-hidden md:rounded-xl md:border md:border-default">
    <div class="flex items-center gap-3 border-b border-default px-2 py-2 md:px-4">
      <UButton
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        aria-label="Voltar"
        :to="{ name: 'my-chats' }"
      />

      <UAvatar
        referrerpolicy="no-referrer"
        :src="peer.avatarUrl || undefined"
        :alt="peer.name || 'Utilizador'"
        :text="peerInitial"
      />

      <p
        class="min-w-0 flex-1 truncate text-base font-semibold text-highlighted"
        v-text="peer.name || 'Utilizador'"
      />
    </div>

    <!-- о каком объявлении разговор: отдельной строкой, а не мелкой ссылкой в шапке -->
    <NuxtLink
      v-if="post && postRoute"
      :to="postRoute"
      class="flex items-center gap-3 border-b border-default px-4 py-2 transition-colors hover:bg-elevated/60"
    >
      <img
        v-if="post.preview"
        :src="post.preview"
        :alt="post.title || ''"
        class="size-11 shrink-0 rounded-lg object-cover"
      >

      <div class="min-w-0 flex-1">
        <p
          class="truncate text-sm text-default"
          v-text="post.title"
        />

        <p class="flex items-center gap-2 text-sm font-semibold text-highlighted">
          {{ postPrice }}

          <UBadge
            v-if="isPostClosed"
            label="Indisponível"
            color="neutral"
            variant="subtle"
            size="sm"
          />
        </p>
      </div>

      <UIcon
        name="i-lucide-chevron-right"
        class="size-4 shrink-0 text-muted"
      />
    </NuxtLink>

    <p
      v-else
      class="border-b border-default px-4 py-2 text-sm text-muted"
    >
      Anúncio removido
    </p>

    <div
      ref="scrollArea"
      class="flex flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-4 py-3"
    >
      <div
        v-if="!messages.length"
        class="m-auto flex max-w-xs flex-col items-center gap-3 text-center"
      >
        <p class="text-sm text-muted">
          Escreva a primeira mensagem ou escolha uma pergunta
        </p>

        <div class="flex flex-wrap justify-center gap-2">
          <button
            v-for="reply in QUICK_REPLIES"
            :key="reply"
            type="button"
            class="rounded-full border border-default px-3 py-1.5 text-sm text-default transition-colors hover:border-accented hover:bg-elevated"
            @click="fillDraft(reply)"
          >
            {{ reply }}
          </button>
        </div>
      </div>

      <template
        v-for="row in messageRows"
        :key="row.message.id"
      >
        <p
          v-if="row.dayLabel"
          class="py-2 text-center text-xs text-muted"
          v-text="row.dayLabel"
        />

        <div
          class="flex"
          :class="row.message.isMine ? 'justify-end' : 'justify-start'"
        >
          <div
            class="max-w-[80%] rounded-2xl px-3 py-2 md:max-w-[65%]"
            :class="row.message.isMine ?
              'rounded-br-md bg-primary text-inverted' :
              'rounded-bl-md bg-elevated text-highlighted'"
          >
            <p
              class="whitespace-pre-wrap break-words text-sm"
              v-text="row.message.body"
            />

            <p class="mt-0.5 flex items-center justify-end gap-1 text-[11px] leading-none opacity-70">
              {{ formatTime(row.message.createdAt) }}

              <UIcon
                v-if="row.message.isMine"
                :name="row.message.readAt ? 'i-lucide-check-check' : 'i-lucide-check'"
                class="size-3.5"
              />
            </p>
          </div>
        </div>
      </template>
    </div>

    <form
      class="flex items-end gap-2 border-t border-default px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:pb-2"
      @submit.prevent="send"
    >
      <UTextarea
        v-model="draft"
        placeholder="Escreva uma mensagem…"
        autoresize
        :rows="1"
        :maxrows="5"
        size="lg"
        variant="soft"
        class="flex-1"
        :ui="{ base: 'rounded-2xl' }"
        @keydown.enter.exact.prevent="send"
      />

      <UButton
        type="submit"
        icon="i-lucide-arrow-up"
        aria-label="Enviar"
        color="primary"
        size="lg"
        class="size-10 shrink-0 justify-center rounded-full p-0"
        :loading="isSending"
        :disabled="!draft.trim()"
      />
    </form>
  </div>
</template>
