<script setup lang="ts">
useSeoMeta({ title: '愛用工具' })

const { data: page } = await useAsyncData('pages-uses', () => queryCollection('pages').path('/pages/uses').first())

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: '[uses] 找不到 content/pages/uses.md', fatal: true })
}
</script>

<template>
  <main class="layout-container pb-20">
    <h1 class="page-title">
      愛用工具
    </h1>
    <p class="page-sub-title">
      收藏了我最常用的工具、軟體或各種設備
    </p>

    <div class="-mt-6">
      <ContentRenderer
        v-if="page"
        :value="page"
      />
    </div>
  </main>
</template>
