<script setup lang="ts">
import { useField, useForm } from 'vee-validate';
import { object, string } from 'yup';
import { useUser } from '~/composables/useUser';
import type { ImageInput } from '~/types/post';
import type { ProfileUpdateInput } from '~/types/user';
import { getApiErrorMessage } from '~/utils/apiError';
import { PHONE_REG_EXP } from '~/constants/reg-exps';


useHead({
  title: 'Configurações da conta – Ambo Market',
  meta: [
    { key: 'description', name: 'description', content: 'Edite o seu perfil, foto e número de telefone na Ambo Market.' },
    { key: 'robots', name: 'robots', content: 'noindex, nofollow' },
  ],
});

const { currentUser, updateProfile } = useUser();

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
    class="max-w-xl space-y-3"
    @submit.prevent="saveSettings"
  >
    <h1 class="text-lg font-bold text-highlighted">
      Configurações
    </h1>

    <div class="rounded-2xl border border-default bg-default p-5">
      <input
        ref="photoInputRef"
        class="hidden"
        type="file"
        accept="image/jpg,image/jpeg,image/png,image/bmp"
        @change="selectPhoto"
      >

      <button
        type="button"
        aria-label="Alterar foto"
        class="flex w-full items-center gap-4 text-left"
        @click="openPhotoDialog"
      >
        <div class="relative shrink-0">
          <UAvatar
            :src="photoPreviewUrl || undefined"
            :alt="name || 'Foto'"
            :text="name"
            size="2xl"
            class="ring-2 ring-default"
          />

          <span
            class="absolute bottom-0 right-0 flex size-6 items-center justify-center rounded-full bg-primary shadow-sm"
          >
            <UIcon
              name="i-lucide-camera"
              class="size-3.5 text-white"
            />
          </span>
        </div>

        <div class="min-w-0">
          <p class="text-sm font-semibold text-highlighted">
            Foto
          </p>

          <p class="mt-0.5 text-xs text-muted">
            Alterar foto
          </p>
        </div>

        <UIcon
          name="i-lucide-chevron-right"
          class="ml-auto size-4 shrink-0 text-muted"
        />
      </button>
    </div>

    <div class="rounded-2xl border border-default bg-default divide-y divide-default overflow-hidden">
      <div class="px-5 py-4">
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
      </div>

      <div class="px-5 py-4">
        <UFormField
          label="Número de telefone"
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
      </div>
    </div>

    <UAlert
      v-if="backendError"
      color="error"
      variant="soft"
      title="Não foi possível guardar as configurações"
      :description="backendError"
    />

    <UButton
      type="submit"
      color="primary"
      size="lg"
      :loading="isLoading"
      block
      label="Guardar alterações"
    />

    <div class="flex justify-center border-t border-default pt-3 md:justify-start">
      <UButton
        type="button"
        color="error"
        variant="ghost"
        icon="i-lucide-log-out"
        label="Sair"
        @click="logout"
      />
    </div>
  </form>
</template>
