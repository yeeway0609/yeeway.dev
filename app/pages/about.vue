<script setup lang="ts">
useSeoMeta({ title: '關於我' })

const { data: page } = await useAsyncData('pages-about', () => queryCollection('pages').path('/pages/about').first())

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: '[about] 找不到 content/pages/about.md', fatal: true })
}
</script>

<template>
  <main class="layout-container min-h-[calc(100vh-var(--spacing-header))] pb-20">
    <h1 class="page-title">
      關於我
    </h1>
    <NuxtImg
      class="mt-6 rounded-full"
      src="/assets/alex-avatar.jpeg"
      alt="Alex Su"
      width="120"
      height="120"
      format="webp"
    />

    <ContentRenderer
      v-if="page"
      :value="page"
    />
  </main>
</template>
