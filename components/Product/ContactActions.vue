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

const isBar = computed(() => props.layout === 'bar');
const buttonLayout = computed(() => (isBar.value ? { class: 'flex-1' } : { block: true }));

const canShowCloseButton = computed(() => props.isOwner && props.canClose);
// владельцу свой контакт не нужен: у него только закрытие объявления
const isContactVisible = computed(() => !props.isOwner);
const isCallDisabled = computed(() => !props.phoneLink || props.isUnavailable);
</script>

<template>
  <UButton
    v-if="!isOwner"
    label="Conversar"
    icon="i-lucide-message-circle"
    color="primary"
    variant="soft"
    v-bind="buttonLayout"
    :loading="isChatLoading"
    :disabled="isUnavailable"
    @click="emit('chat')"
  />

  <UButton
    v-if="canShowCloseButton"
    label="Fechar anúncio"
    icon="i-lucide-lock"
    color="neutral"
    variant="soft"
    v-bind="buttonLayout"
    @click="emit('closePost')"
  />

  <template v-if="isContactVisible">
    <UButton
      v-if="!hasContact"
      label="Contacto indisponível"
      icon="i-lucide-phone-off"
      color="neutral"
      variant="soft"
      v-bind="buttonLayout"
      disabled
    />

    <UButton
      v-else-if="!revealedPhone"
      label="Mostrar contacto"
      icon="i-lucide-phone"
      color="primary"
      v-bind="buttonLayout"
      :loading="isContactLoading"
      :disabled="isUnavailable"
      @click="emit('showContact')"
    />

    <template v-else>
      <p
        v-if="!isBar"
        class="text-center text-sm font-semibold text-highlighted"
        v-text="revealedPhone"
      />

      <UButton
        label="Ligar ao vendedor"
        :href="phoneLink"
        icon="i-lucide-phone"
        color="primary"
        v-bind="buttonLayout"
        :disabled="isCallDisabled"
        @click="emit('call')"
      />

      <template v-if="whatsappLink">
        <UButton
          v-if="isBar"
          icon="i-simple-icons-whatsapp"
          size="md"
          :href="whatsappLink"
          target="_blank"
          aria-label="Contactar no WhatsApp"
          :class="WHATSAPP_CLASS"
          :disabled="isUnavailable"
          @click="emit('whatsapp')"
        />

        <UButton
          v-else
          label="WhatsApp"
          :href="whatsappLink"
          target="_blank"
          icon="i-simple-icons-whatsapp"
          block
          :disabled="isUnavailable"
          :class="WHATSAPP_CLASS"
          @click="emit('whatsapp')"
        />
      </template>
    </template>
  </template>
</template>
