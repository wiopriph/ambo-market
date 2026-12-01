<script setup lang="ts">
// регистрация живёт на /auth: старый адрес остался в поиске и внешних ссылках
definePageMeta({
  middleware: defineNuxtRouteMiddleware(to =>
    navigateTo({ name: 'auth', query: { ...to.query, mode: 'register' } }, { redirectCode: 301 })),
});
</script>
