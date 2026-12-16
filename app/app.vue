<script setup lang="ts">
const route = useRoute()
const canonicalUrl = computed(() => new URL(route.path, SITE.url).href)

useHead({
  titleTemplate: title => (!title || title === SITE.title ? SITE.title : `${title} | ${SITE.title}`),
  link: [
    { rel: 'canonical', href: canonicalUrl },
    { rel: 'author', href: SITE.url },
  ],
})

useSeoMeta({
  title: SITE.title,
  description: SITE.description,
  author: 'Alex Su',
  ogTitle: '%s',
  ogDescription: SITE.description,
  ogUrl: canonicalUrl,
  ogImage: { url: SITE.ogImage, width: 1200, height: 630 },
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator color="var(--primary)" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
