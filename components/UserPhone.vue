<script setup lang="ts">
import { useField, useForm } from 'vee-validate';
import { object, string } from 'yup';
import { vMaska } from 'maska/vue';
import { useUser } from '~/composables/useUser';
import { PHONE_REG_EXP } from '~/constants/reg-exps';
import { getApiErrorMessage } from '~/utils/apiError';


defineProps<{
  notice?: string;
}>();

const { currentUser, updateProfile } = useUser();

const { errors, handleSubmit, setFieldValue } = useForm({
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

watch(currentUser, (user) => {
  if (!user) {
    return;
  }

  setFieldValue('name', user.name ?? '');
  setFieldValue('phone', user.phone ?? '');
}, { immediate: true });

const isLoading = ref(false);
const backendError = ref('');

const saveProfile = handleSubmit.withControlled(async () => {
  if (isLoading.value) {
    return;
  }

  isLoading.value = true;
  backendError.value = '';

  try {
    await updateProfile({
      'display_name': name.value.trim(),
      phone: phone.value.replace(/\s+/g, ''),
    });
  } catch (error) {
    backendError.value = getApiErrorMessage(error, 'Não foi possível guardar. Tente novamente.');
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <!-- не form: блок стоит внутри формы публикации, а вложенные формы невалидны -->
  <div
    class="space-y-4 rounded-2xl border bg-default p-5"
    :class="notice ? 'border-error' : 'border-default'"
    @keydown.enter.prevent="saveProfile"
  >
    <div>
      <p class="text-sm font-semibold text-highlighted">
        Contacto para os compradores
      </p>

      <p class="mt-0.5 text-xs text-muted">
        Os compradores precisam do seu nome e telefone para falar consigo. Guarde-os antes de publicar.
      </p>

      <p
        v-if="notice"
        class="mt-2 text-sm text-error"
        v-text="notice"
      />
    </div>

    <div class="space-y-4">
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
        :error="errors.phone"
        name="phone"
        required
      >
        <UInput
          v-model="phone"
          v-maska="'+244 ### ### ###'"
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
        :description="backendError"
      />

      <UButton
        type="button"
        color="primary"
        size="lg"
        block
        :loading="isLoading"
        label="Guardar e continuar"
        @click="saveProfile"
      />
    </div>
  </div>
</template>
