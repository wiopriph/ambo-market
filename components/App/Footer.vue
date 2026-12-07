<script setup lang="ts">
import { useFeedback } from '~/composables/useFeedback';
import { usePosts } from '~/composables/usePosts';
import { CATEGORIES } from '~/constants/categories';
import { CITIES } from '~/constants/cities';


const { openFeedback } = useFeedback();
const { cityId } = usePosts();

const year = new Date().getFullYear();

const POPULAR_CATEGORY_IDS = ['vehicles', 'real-estate', 'electronics', 'fashion', 'jobs', 'services'];

const categoryLinks = computed(() =>
  POPULAR_CATEGORY_IDS
    .map(id => CATEGORIES.find(category => category.id === id))
    .filter((category): category is NonNullable<typeof category> => !!category)
    .map(category => ({
      label: category.name,
      to: { name: 'cityId-categoryId', params: { cityId: cityId.value, categoryId: category.id } },
    })),
);

// в подвале ссылки на все города, которые названы в его тексте ниже
const FOOTER_CITY_IDS = ['luanda', 'benguela', 'huambo', 'lobito', 'lubango', 'malanje', 'cabinda'];

const cityLinks = computed(() =>
  CITIES
    .filter(city => FOOTER_CITY_IDS.includes(city.id))
    .map(city => ({
      label: city.name,
      to: { name: 'cityId', params: { cityId: city.id } },
    })),
);

const aboutLinks = [
  { label: 'Publicar anúncio', to: { name: 'product-create' } },
  { label: 'Sobre', to: { name: 'about' } },
  { label: 'Blog', to: { name: 'blog' } },
];

const legalLinks = [
  { label: 'Termos de Uso', to: { name: 'terms' } },
  { label: 'Política de Privacidade', to: { name: 'privacy' } },
];

const socialLinks = [
  { name: 'Facebook', url: 'https://www.facebook.com/ambo.market', icon: 'i-lucide-facebook' },
  { name: 'Instagram', url: 'https://www.instagram.com/ambo.market', icon: 'i-lucide-instagram' },
  { name: 'Youtube', url: 'https://www.youtube.com/@ambo.market', icon: 'i-lucide-youtube' },
];
</script>

<template>
  <footer class="mt-auto border-t border-default bg-default">
    <div class="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6">
      <div class="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        <div class="col-span-2 sm:col-span-3 lg:col-span-2">
          <ULink
            :to="{ name: 'index' }"
            aria-label="Página inicial"
            class="inline-flex"
          >
            <img
              src="/icon-logo.svg"
              alt="Ambo Market"
              width="180"
              height="32"
              class="h-6 w-auto dark:invert"
            >
          </ULink>

          <p class="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            Classificados grátis em Angola. Compre e venda sem comissões.
          </p>

          <div class="-ml-1.5 mt-3 flex gap-1">
            <UButton
              v-for="social in socialLinks"
              :key="social.name"
              :to="social.url"
              :aria-label="social.name"
              :icon="social.icon"
              color="neutral"
              variant="ghost"
              size="sm"
              target="_blank"
              rel="noopener noreferrer"
            />
          </div>
        </div>

        <nav
          aria-label="Ambo Market"
          class="flex flex-col gap-2.5"
        >
          <p class="text-sm font-medium text-highlighted">
            Ambo Market
          </p>

          <ULink
            v-for="link in aboutLinks"
            :key="link.label"
            :to="link.to"
            class="text-sm text-muted transition-colors hover:text-highlighted"
          >
            {{ link.label }}
          </ULink>

          <button
            type="button"
            class="text-left text-sm text-muted transition-colors hover:text-highlighted"
            @click="openFeedback('idea')"
          >
            Deixe a sua opinião
          </button>
        </nav>

        <nav
          aria-label="Categorias"
          class="flex flex-col gap-2.5"
        >
          <p class="text-sm font-medium text-highlighted">
            Categorias
          </p>

          <ULink
            v-for="link in categoryLinks"
            :key="link.label"
            :to="link.to"
            class="text-sm text-muted transition-colors hover:text-highlighted"
          >
            {{ link.label }}
          </ULink>
        </nav>

        <!-- на мобилке города идут в две колонки, чтобы не тянуть подвал одиноким столбцом -->
        <nav
          aria-label="Cidades"
          class="col-span-2 sm:col-span-1"
        >
          <p class="text-sm font-medium text-highlighted">
            Cidades
          </p>

          <div class="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-1">
            <ULink
              v-for="link in cityLinks"
              :key="link.label"
              :to="link.to"
              class="text-sm text-muted transition-colors hover:text-highlighted"
            >
              {{ link.label }}
            </ULink>
          </div>
        </nav>
      </div>

      <div class="mt-10 border-t border-default pt-6">
        <p class="max-w-3xl text-xs leading-relaxed text-dimmed">
          Ambo Market — classificados grátis em Angola. Compra e venda online em Luanda, Benguela, Huambo, Lobito,
          Cabinda e toda Angola. Carros, imóveis, telemóveis, eletrónica e serviços.
        </p>

        <div class="mt-4 flex items-center justify-between gap-4">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span>© {{ year }} Ambo.Market</span>

            <ULink
              v-for="link in legalLinks"
              :key="link.label"
              :to="link.to"
              class="transition-colors hover:text-highlighted"
            >
              {{ link.label }}
            </ULink>
          </div>

          <UColorModeButton
            size="sm"
            class="shrink-0"
          />
        </div>
      </div>
    </div>
  </footer>
</template>
