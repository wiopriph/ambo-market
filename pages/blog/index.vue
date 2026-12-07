<script setup lang="ts">
import { buildPageMeta } from '~/utils/pageMeta';


const route = useRoute();

const PER_PAGE = 20;

const selectedTag = computed(() => {
  const tags = route.query.tags;

  if (typeof tags === 'string') {
    return tags;
  }

  if (Array.isArray(tags) && typeof tags[0] === 'string') {
    return tags[0];
  }

  return '';
});

const createBlogQuery = () => {
  const query = queryCollection('blog').order('date', 'DESC');

  if (selectedTag.value) {
    query.where('tags', 'LIKE', `%${selectedTag.value}%`);
  }

  return query;
};

const { data: posts } = await useAsyncData(
  () => `blog-${selectedTag.value || 'all'}-${route.query.page || 1}`,
  () => createBlogQuery()
    .limit(PER_PAGE)
    .skip(((Number(route.query.page) || 1) - 1) * PER_PAGE)
    .all(),
  { watch: [() => route.query] },
);

const TAGS = [
  'Novidades',
  'Vender',
  'Comprar',
  'Segurança',
  'Carros',
  'Imóveis',
  'Eletrónicos',
  'Negócios',
];

const currentTag = computed(() => selectedTag.value);

const tagsList = computed(() => [
  { title: 'Todos os temas', value: '', route: { name: 'blog' } },
  ...TAGS.map(tag => ({ title: tag, value: tag, route: { name: 'blog', query: { tags: tag } } })),
].map(tag => ({ ...tag, isActive: tag.value === currentTag.value })));


const { data: postCount } = await useAsyncData(
  () => `blog-count-${selectedTag.value || 'all'}`,
  () => createBlogQuery().count(),
  { watch: [() => route.query] },
);


const totalPages = computed(() => postCount.value ? Math.ceil(postCount.value / PER_PAGE) : 1);
const currentPage = computed(() => Number(route.query.page) || 1);

const hasPagination = computed(() => totalPages.value && totalPages.value > 1);


const metaTitle = 'Blog Ambo Market – Dicas para Comprar e Vender Carros, Imóveis e Mais em Angola';
const metaDescription = 'Guias e dicas para comprar e vender em Angola: como anunciar grátis, negociar carros usados, encontrar emprego, arrendar imóveis e muito mais no Ambo Market.';

useHead({ title: metaTitle, meta: buildPageMeta(metaTitle, metaDescription) });

const breadcrumbs = [
  { label: 'Página Inicial', to: { name: 'index' } },
  { label: 'Blog' },
];
</script>

<template>
  <div class="space-y-6">
    <UBreadcrumb
      :items="breadcrumbs"
      class="hidden sm:flex"
    />

    <div>
      <h1 class="text-xl font-semibold text-highlighted sm:text-2xl">
        Blog da Ambo Market
      </h1>

      <p class="mt-1 max-w-2xl text-sm text-muted">
        Dicas, guias passo a passo e novidades para comprar e vender em Angola.
      </p>
    </div>

    <div class="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      <NuxtLink
        v-for="tag in tagsList"
        :key="tag.title"
        :to="tag.route"
        class="shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
        :class="tag.isActive ? 'bg-inverted text-inverted' : 'bg-elevated text-muted hover:text-highlighted'"
        :aria-current="tag.isActive ? 'page' : undefined"
      >
        {{ tag.title }}
      </NuxtLink>
    </div>

    <div
      v-if="posts?.length"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <BlogCard
        v-for="post in posts"
        :key="post.path"
        :path="post.path"
        :title="post.title"
        :description="post.description"
        :image="post.image"
      />
    </div>

    <UEmpty
      v-else
      icon="i-lucide-search-x"
      title="Nenhum artigo encontrado"
      description="Ainda não há artigos sobre este tema. Experimente outro."
    />

    <div
      v-if="hasPagination"
      class="flex justify-center"
    >
      <UIPagination
        :page="currentPage"
        :total="postCount || 0"
        :itemsPerPage="PER_PAGE"
        size="sm"
      />
    </div>
  </div>
</template>
