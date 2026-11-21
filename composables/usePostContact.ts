import { useApi } from '~/composables/useApi';
import { useUser } from '~/composables/useUser';
import { CLICK_CALL, CLICK_CHAT, CLICK_WHATSAPP, VIEW_CONTACT } from '~/constants/analytics-events';
import { getApiErrorMessage } from '~/utils/apiError';


/**
 * Связь с продавцом на странице объявления: раскрытие телефона, звонок, WhatsApp и чат.
 * Телефон не приходит с объявлением и раскрывается по клику: это защита
 * от парсинга базы продавцов и метрика лида view_contact.
 */
export function usePostContact(postId: Ref<string>, postTitle: Ref<string | null | undefined>) {
  const api = useApi();
  const route = useRoute();
  const toast = useToast();
  const { pushEvent } = useAnalyticsEvent();
  const { uid } = useUser();

  const revealedPhone = ref<string | null>(null);
  const isContactLoading = ref(false);

  const showContact = async () => {
    if (isContactLoading.value || revealedPhone.value) {
      return;
    }

    isContactLoading.value = true;

    try {
      const { phone } = await api.posts.getContact(postId.value);

      revealedPhone.value = phone;
      pushEvent(VIEW_CONTACT, { 'product_id': postId.value });
    } catch (contactError) {
      toast.add({
        title: getApiErrorMessage(contactError, 'Não foi possível obter o contacto'),
        color: 'error',
        icon: 'i-lucide-circle-alert',
      });
    } finally {
      isContactLoading.value = false;
    }
  };

  const phoneLink = computed(() => (revealedPhone.value ? `tel:${revealedPhone.value}` : undefined));

  const whatsappLink = computed(() => {
    const phone = revealedPhone.value?.replace(/\D/g, '');

    if (!phone) {
      return undefined;
    }

    const text = encodeURIComponent(
      `Olá! Vi o seu anúncio "${postTitle.value ?? ''}" no Ambo Market e tenho interesse.`,
    );

    return `https://wa.me/${phone}?text=${text}`;
  });

  const trackWhatsapp = () => pushEvent(CLICK_WHATSAPP, { 'product_id': postId.value });
  const trackCall = () => pushEvent(CLICK_CALL, { 'product_id': postId.value });

  const isChatLoading = ref(false);

  const openChat = async () => {
    pushEvent(CLICK_CHAT, { 'product_id': postId.value });

    if (!uid.value) {
      navigateTo({ name: 'auth', query: { redirect: route.fullPath } });

      return;
    }

    isChatLoading.value = true;

    try {
      const { id } = await api.chats.open(postId.value);

      await navigateTo({ name: 'my-chats-chatId', params: { chatId: id } });
    } catch (chatError) {
      toast.add({
        title: getApiErrorMessage(chatError, 'Não foi possível iniciar a conversa'),
        color: 'error',
      });
    } finally {
      isChatLoading.value = false;
    }
  };

  return {
    revealedPhone,
    isContactLoading,
    showContact,
    phoneLink,
    whatsappLink,
    trackWhatsapp,
    trackCall,
    isChatLoading,
    openChat,
  };
}
