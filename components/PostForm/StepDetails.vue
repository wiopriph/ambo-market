<script setup lang="ts">
import { CITIES } from '~/constants/cities';
import formatCurrency from '~/utils/formatCurrency';


defineProps<{
  errors: Partial<Record<'price' | 'cityId' | 'description', string>>;
}>();

const price = defineModel<string>('price', { required: true });
const cityId = defineModel<string>('cityId', { required: true });
const description = defineModel<string>('description', { required: true });

const citiesItems = CITIES
  .filter(city => city.id !== 'all')
  .map(city => ({ value: city.id, label: city.name }));

// подсказка под полем: введённое число в читаемом виде, "1 500 000 kz"
const priceHint = computed(() => (Number(price.value) > 0 ? formatCurrency(price.value) : ''));
</script>

<template>
  <div class="rounded-2xl border border-default bg-default divide-y divide-default overflow-hidden">
    <div class="px-5 py-4">
      <UFormField
        label="Preço"
        :error="errors.price"
        name="price"
        required
      >
        <UInput
          v-model="price"
          name="price"
          type="number"
          min="0"
          inputmode="numeric"
          placeholder="0"
          size="lg"
          class="w-full"
          :ui="{ trailing: 'pointer-events-none' }"
        >
          <template #trailing>
            <span class="text-sm text-muted">kz</span>
          </template>
        </UInput>

        <template #hint>
          <span
            v-if="priceHint"
            class="text-xs text-muted"
            v-text="priceHint"
          />
        </template>
      </UFormField>
    </div>

    <div class="px-5 py-4">
      <UFormField
        label="Cidade"
        :error="errors.cityId"
        name="city"
        required
      >
        <USelect
          v-model="cityId"
          :items="citiesItems"
          valueKey="value"
          labelKey="label"
          placeholder="Selecione uma cidade"
          size="lg"
          class="w-full"
        />
      </UFormField>
    </div>

    <div class="px-5 py-4">
      <UFormField
        label="Descrição"
        :error="errors.description"
        name="description"
        required
      >
        <UTextarea
          v-model="description"
          name="description"
          placeholder="Estado do produto, tempo de uso, motivo da venda, entrega..."
          :rows="5"
          :maxrows="10"
          autoresize
          size="lg"
          class="w-full"
        />
      </UFormField>
    </div>
  </div>
</template>
