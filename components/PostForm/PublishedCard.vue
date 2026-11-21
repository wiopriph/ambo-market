<script setup lang="ts">
import type { PublishedPost } from '~/constants/postForm';


const props = defineProps<{
  post: PublishedPost;
}>();

const emit = defineEmits<{
  newPost: [];
}>();

const sharedPost = computed(() => ({
  id: props.post.id,
  title: props.post.title,
  price: props.post.rawPrice,
  cityId: props.post.cityId,
  categoryId: props.post.categoryId,
  subcategoryId: props.post.subcategoryId,
  brandId: props.post.brandId,
}));

const postRoute = computed(() => ({ name: 'product-productId', params: { productId: props.post.id } }));
</script>

<template>
  <div class="space-y-5 rounded-2xl border border-default bg-default px-5 py-8 text-center">
    <div class="mx-auto flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
      <UIcon
        name="i-lucide-check"
        class="size-7"
      />
    </div>

    <div>
      <h1 class="text-lg font-bold text-highlighted">
        Anúncio publicado!
      </h1>

      <p class="mt-1 text-sm text-muted">
        Já está visível para os compradores.
      </p>
    </div>

    <div class="flex items-center gap-3 rounded-xl border border-default p-3 text-left">
      <img
        :src="post.image"
        alt=""
        class="size-16 shrink-0 rounded-lg bg-muted object-cover"
      >

      <div class="min-w-0">
        <p
          class="truncate text-sm font-bold text-highlighted"
          v-text="post.price"
        />

        <p
          class="truncate text-sm text-toned"
          v-text="post.title"
        />

        <p
          class="truncate text-xs text-muted"
          v-text="post.cityName"
        />
      </div>
    </div>

    <div class="space-y-2">
      <p class="text-sm text-muted">
        Partilhe o anúncio para vender mais depressa.
      </p>

      <ProductShareButtons
        :post="sharedPost"
        placement="post_publish"
      />
    </div>

    <div class="flex gap-2">
      <UButton
        :to="postRoute"
        color="neutral"
        variant="ghost"
        label="Ver anúncio"
        class="flex-1 justify-center"
      />

      <UButton
        type="button"
        color="neutral"
        variant="ghost"
        icon="i-lucide-plus"
        label="Publicar outro"
        class="flex-1 justify-center"
        @click="emit('newPost')"
      />
    </div>
  </div>
</template>
