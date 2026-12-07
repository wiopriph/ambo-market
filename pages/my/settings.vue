<script setup lang="ts">
import { useField, useForm } from 'vee-validate';
import { object, string } from 'yup';
import { useUser } from '~/composables/useUser';
import type { ImageInput } from '~/types/post';
import type { ProfileUpdateInput } from '~/types/user';
import { getApiErrorMessage } from '~/utils/apiError';
import { PHONE_REG_EXP } from '~/constants/reg-exps';


useHead({
  title: 'Definições da conta – Ambo Market',
  meta: [
    { key: 'description', name: 'description', content: 'Edite o seu perfil, foto e número de telefone na Ambo Market.' },
    { key: 'robots', name: 'robots', content: 'noindex, nofollow' },
  ],
});

const { currentUser, updateProfile } = useUser();
const toast = useToast();

const { signOut } = useAuth();

// сначала уходим с закрытых страниц: без сессии они ломаются
const logout = async () => {
  await navigateTo('/');
  await signOut();
};

const {
  errors,
  handleSubmit,
  setFieldValue,
} = useForm({
  initialValues: { name: '', phone: '' },
  validationSchema: object({
    name: string().required('Este campo é obrigatório'),
    phone: string()
      .required('Este campo é obrigatório')
      .matches(PHONE_REG_EXP, 'Formato incorreto do telefone'),
  }),
});

const { value: name } = useField<string>('name');
const { value: phone } = useField<string>('phone');

const photoFile = ref<File | null>(null);
const photoInputRef = ref<HTMLInputElement | null>(null);
const photoPreviewUrl = ref('');
const uploadedPhoto = ref<ImageInput | null>(null);

const formatPhone = (value: string) => {
  let digits = value.replace(/\D/g, '');

  if (!digits) {
    return '';
  }

  if (digits.startsWith('244')) {
    digits = digits.slice(3);
  }

  digits = digits.slice(0, 9);

  const parts = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)].filter(Boolean);

  return ['+244', ...parts].join(' ');
};

const { compressOne } = useImageCompression();

// аватар жмём на клиенте до 360px - сервер больше не перекодирует
const fileToImage = (file: File): Promise<ImageInput> => compressOne(file, 'avatar');

watch(
  currentUser,
  (user) => {
    if (!user) {
      return;
    }

    setFieldValue('name', user.name ?? '');
    setFieldValue('phone', formatPhone(user.phone ?? ''));
    photoPreviewUrl.value = user.avatarUrl ?? '';
  },
  { immediate: true },
);

watch(phone, (value) => {
  const formattedPhone = formatPhone(value);

  if (formattedPhone !== value) {
    phone.value = formattedPhone;
  }
});

watch(photoFile, async (file) => {
  if (!file) {
    uploadedPhoto.value = null;
    photoPreviewUrl.value = currentUser.value?.avatarUrl ?? '';

    return;
  }

  const image = await fileToImage(file);

  uploadedPhoto.value = image;
  photoPreviewUrl.value = image.base64;
});

const openPhotoDialog = () => photoInputRef.value?.click();

const selectPhoto = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  if (!file) {
    return;
  }

  photoFile.value = file;
  input.value = '';
};

const isLoading = ref(false);
const backendError = ref('');

const profileRoute = computed(() => ({
  name: 'user-userId-status',
  params: { userId: currentUser.value?.id ?? '' },
}));

const saveSettings = handleSubmit.withControlled(async () => {
  if (isLoading.value) {
    return;
  }

  isLoading.value = true;
  backendError.value = '';

  try {
    const payload: ProfileUpdateInput = {
      'display_name': name.value.trim(),
      phone: phone.value.replace(/\s+/g, ''),
    };

    if (uploadedPhoto.value) {
      payload.image = uploadedPhoto.value;
    }

    await updateProfile(payload);
    photoFile.value = null;

    toast.add({ title: 'Alterações guardadas', color: 'success', icon: 'i-lucide-check' });
  } catch (error) {
    backendError.value = getApiErrorMessage(error, 'Não foi possível guardar. Tente novamente.');
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <form
    v-if="currentUser"
    class="max-w-xl space-y-6"
    @submit.prevent="saveSettings"
  >
    <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
      Definições
    </h1>

    <input
      ref="photoInputRef"
      class="hidden"
      type="file"
      accept="image/jpg,image/jpeg,image/png,image/bmp"
      @change="selectPhoto"
    >

    <section class="space-y-5">
      <div class="flex items-center gap-4">
        <button
          type="button"
          class="shrink-0 rounded-full transition-opacity hover:opacity-80"
          aria-label="Alterar foto"
          @click="openPhotoDialog"
        >
          <UAvatar
            referrerpolicy="no-referrer"
            :src="photoPreviewUrl || undefined"
            :alt="name || 'Foto'"
            :text="name"
            size="3xl"
          />
        </button>

        <div class="min-w-0">
          <UButton
            type="button"
            label="Alterar foto"
            icon="i-lucide-camera"
            color="neutral"
            variant="outline"
            @click="openPhotoDialog"
          />

          <p class="mt-1.5 text-xs text-muted">
            JPG ou PNG. Os compradores veem a foto no seu perfil.
          </p>
        </div>
      </div>

      <UFormField
        label="Nome"
        :error="errors.name"
        name="name"
        required
      >
        <UInput
          v-model="name"
          name="name"
          type="text"
          autocomplete="name"
          placeholder="O seu nome"
          size="lg"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Número de telefone"
        hint="Visível nos seus anúncios"
        :error="errors.phone"
        name="phone"
        required
      >
        <UInput
          v-model="phone"
          name="phone"
          type="tel"
          autocomplete="tel-national"
          inputmode="tel"
          placeholder="+244 900 000 000"
          size="lg"
          class="w-full"
        />
      </UFormField>

      <UAlert
        v-if="backendError"
        color="error"
        variant="soft"
        title="Não foi possível guardar as definições"
        :description="backendError"
      />

      <UButton
        type="submit"
        color="primary"
        size="lg"
        :loading="isLoading"
        label="Guardar alterações"
        class="w-full justify-center sm:w-auto"
      />
    </section>

    <section class="border-t border-default pt-6">
      <h2 class="text-base font-semibold text-highlighted">
        Conta
      </h2>

      <p
        v-if="currentUser.email"
        class="mt-1 truncate text-sm text-muted"
      >
        {{ currentUser.email }}
      </p>

      <div class="mt-4 flex flex-wrap gap-2">
        <UButton
          :to="profileRoute"
          label="Ver o meu perfil"
          icon="i-lucide-user"
          color="neutral"
          variant="outline"
        />

        <UButton
          type="button"
          label="Sair"
          icon="i-lucide-log-out"
          color="neutral"
          variant="ghost"
          @click="logout"
        />
      </div>
    </section>
  </form>
</template>
