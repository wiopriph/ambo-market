<script setup lang="ts">
const WHATSAPP_CLASS = 'bg-[#25D366] hover:bg-[#1ebe5b] text-white';

const props = defineProps<{
  // sidebar: кнопки столбиком на десктопе; bar: в ряд в закреплённой панели на мобилке
  layout: 'sidebar' | 'bar';
  isOwner: boolean;
  canClose: boolean;
  hasContact: boolean;
  isUnavailable: boolean;
  revealedPhone: string | null;
  phoneLink?: string;
  whatsappLink?: string;
  isContactLoading: boolean;
  isChatLoading: boolean;
}>();

const emit = defineEmits<{
  chat: [];
  closePost: [];
  showContact: [];
  call: [];
  whatsapp: [];
}>();

const toast = useToast();

const isBar = computed(() => props.layout === 'bar');
const buttonLayout = computed(() => (isBar.value ? { class: 'flex-1' } : { block: true }));

const canShowCloseButton = computed(() => props.isOwner && props.canClose);
const canContact = computed(() => !props.isOwner && !props.isUnavailable);
// без телефона сообщение остаётся единственным способом связи: оно и главное
const chatButtonStyle = computed(() => (props.hasContact ?
  { color: 'neutral' as const, variant: 'outline' as const } :
  { color: 'primary' as const, variant: 'solid' as const }));

const isSheetOpen = ref(false);
// на десктопе номер раскрывается на месте, шторка только в мобильной панели
const isPhoneInline = computed(() => !isBar.value && !!props.revealedPhone);

const onCallClick = () => {
  emit('showContact');

  if (isBar.value) {
    isSheetOpen.value = true;
  }
};

// номер не пришёл: об ошибке уже сказал toast, пустую шторку не держим
watch(() => props.isContactLoading, (isLoading) => {
  if (!isLoading && !props.revealedPhone) {
    isSheetOpen.value = false;
  }
});

const copyPhone = async () => {
  if (!props.revealedPhone) {
    return;
  }

  try {
    await navigator.clipboard.writeText(props.revealedPhone);
    toast.add({ title: 'Número copiado', icon: 'i-lucide-check' });
  } catch {
    toast.add({ title: 'Não foi possível copiar o número', color: 'error' });
  }
};
</script>

<template>
  <UButton
    v-if="canShowCloseButton"
    label="Fechar anúncio"
    icon="i-lucide-lock"
    color="neutral"
    variant="outline"
    size="lg"
    v-bind="buttonLayout"
    @click="emit('closePost')"
  />

  <p
    v-else-if="isUnavailable"
    class="flex-1 py-2 text-center text-sm text-muted"
  >
    Este anúncio já não está disponível
  </p>

  <template v-if="canContact">
    <template v-if="isPhoneInline">
      <p
        class="text-center text-lg font-semibold text-highlighted"
        v-text="revealedPhone"
      />

      <UButton
        label="Ligar"
        :href="phoneLink"
        icon="i-lucide-phone"
        color="primary"
        size="lg"
        block
        @click="emit('call')"
      />

      <UButton
        v-if="whatsappLink"
        label="WhatsApp"
        :href="whatsappLink"
        target="_blank"
        icon="i-simple-icons-whatsapp"
        size="lg"
        block
        :class="WHATSAPP_CLASS"
        @click="emit('whatsapp')"
      />
    </template>

    <UButton
      label="Mensagem"
      icon="i-lucide-message-circle"
      size="lg"
      v-bind="{ ...buttonLayout, ...chatButtonStyle }"
      :class="isBar ? 'order-first' : ''"
      :loading="isChatLoading"
      @click="emit('chat')"
    />

    <UButton
      v-if="hasContact && !isPhoneInline"
      label="Ligar"
      icon="i-lucide-phone"
      color="primary"
      size="lg"
      v-bind="buttonLayout"
      :class="isBar ? '' : 'order-first'"
      :loading="!isBar && isContactLoading"
      @click="onCallClick"
    />

    <UDrawer
      v-if="isBar"
      v-model:open="isSheetOpen"
      direction="bottom"
      title="Contactar o vendedor"
      description="Número de telefone do vendedor"
      :ui="{ description: 'sr-only' }"
    >
      <template #body>
        <div class="flex flex-col gap-2 pb-2">
          <USkeleton
            v-if="!revealedPhone"
            class="mx-auto mb-2 h-8 w-48"
          />

          <p
            v-else
            class="mb-2 text-center text-2xl font-semibold text-highlighted"
            v-text="revealedPhone"
          />

          <UButton
            label="Ligar agora"
            :href="phoneLink"
            icon="i-lucide-phone"
            color="primary"
            size="xl"
            block
            :disabled="!phoneLink"
            @click="emit('call')"
          />

          <UButton
            label="WhatsApp"
            :href="whatsappLink"
            target="_blank"
            icon="i-simple-icons-whatsapp"
            size="xl"
            block
            :disabled="!whatsappLink"
            :class="WHATSAPP_CLASS"
            @click="emit('whatsapp')"
          />

          <UButton
            label="Copiar número"
            icon="i-lucide-copy"
            color="neutral"
            variant="outline"
            size="xl"
            block
            :disabled="!revealedPhone"
            @click="copyPhone"
          />
        </div>
      </template>
    </UDrawer>
  </template>
</template>
