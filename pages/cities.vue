<script setup lang="ts">
import { ALL_CITIES_NAME, CITIES } from '~/constants/cities';
import { buildPageMeta } from '~/utils/pageMeta';


const title = 'Classificados por Cidade em Angola – Luanda, Benguela, Huambo, Soyo | Ambo Market';
const description = 'Encontre classificados na sua cidade: Luanda, Benguela, Huambo, Soyo, Malanje e mais. Compre, venda e negoceie perto de si no Ambo Market.';

useHead({ title, meta: buildPageMeta(title, description) });

const cities = computed(() => CITIES.map(city => ({
  id: city.id,
  name: city.name || ALL_CITIES_NAME,
  description: city.id === 'all' ?
    'Veja anúncios de todas as cidades na Ambo Market.' :
    `Veja classificados em ${city.name}.`,
  icon: city.id === 'all' ? 'i-lucide-map' : 'i-lucide-map-pin',
  route: { name: 'cityId', params: { cityId: city.id } },
})));
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <div>
      <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
        Escolha uma cidade
      </h1>

      <p class="mt-1 text-sm text-muted">
        Encontre classificados em Angola ou vá direto para anúncios perto de si.
      </p>
    </div>

    <div class="divide-y divide-default border-y border-default">
      <NuxtLink
        v-for="city in cities"
        :key="city.id"
        :to="city.route"
        class="flex items-center gap-3 px-1 py-3.5 transition-colors hover:bg-elevated/50"
      >
        <UIcon
          :name="city.icon"
          class="size-5 shrink-0 text-muted"
        />

        <div class="min-w-0 flex-1">
          <p
            class="text-sm font-medium text-highlighted"
            v-text="city.name"
          />

          <p
            class="text-sm text-muted"
            v-text="city.description"
          />
        </div>

        <UIcon
          name="i-lucide-chevron-right"
          class="size-4 shrink-0 text-dimmed"
        />
      </NuxtLink>
    </div>
  </div>
</template>
