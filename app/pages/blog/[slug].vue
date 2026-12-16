<script setup lang="ts">
import { useScroll } from 'motion-v'

const route = useRoute()
const { scrollYProgress } = useScroll()

const { data: post, error } = await useAsyncData(`blog-post:${route.path}`, () =>
  queryCollection('blog')
    .path(route.path)
    .first(),
)

if (error.value) {
  console.error(`[Blog post] Failed to query ${route.path}:`, error.value)
  throw createError({ statusCode: 500, statusMessage: 'Failed to load post', fatal: true })
}

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found', fatal: true })
}

const { title, description, publishedOn, tags, coverImageUrl, path } = post.value

useSeoMeta({
  title,
  description,
  ogDescription: description,
  ogType: 'article',
  ogUrl: `${SITE.url}${path}`,
  ogImage: {
    url: coverImageUrl ?? `${SITE.url}${DEFAULT_COVER_IMAGE}`,
    width: 1200,
    height: 630,
  },
  articlePublishedTime: new Date(publishedOn).toISOString(),
  articleTag: tags,
})

const isTocOpen = ref(false)

const tocLinks = computed(() => post.value?.body.toc?.links ?? [])
</script>

<template>
  <main
    v-if="post"
    class="w-full pb-20"
  >
    <Motion
      class="fixed inset-x-0 top-header z-50 h-[1.5px] origin-left bg-primary"
      :style="{ scaleX: scrollYProgress }"
    />
    <div class="mx-auto flex w-full max-w-(--ui-container) flex-col lg:flex-row lg:items-start lg:justify-between lg:gap-10 lg:px-8">
      <UContentToc
        v-if="tocLinks.length"
        v-model:open="isTocOpen"
        class="mx-0 bg-default sm:mx-0 lg:order-last lg:shrink-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none"
        title="目錄"
        :ui="{ container: 'pt-3.5 pb-2 sm:pt-3.5 sm:pb-2' }"
        :links="tocLinks"
        highlight
        @move="isTocOpen = false"
      >
        <template #leading>
          <Icon
            class="size-4 shrink-0"
            name="quill:list"
          />
        </template>
        <template #bottom>
          <a
            class="flex items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
            href="#"
          >
            <Icon
              class="mr-1.5 size-4"
              name="icon-park-outline:arrow-circle-up"
            />
            回到頂端
          </a>
        </template>
      </UContentToc>

      <div class="w-full max-w-3xl px-4 sm:px-6 lg:px-0">
        <h1 class="mt-4 mb-2 text-2xl font-bold break-all sm:mt-8 sm:text-3xl/tight sm:break-normal">
          {{ post.title }}
        </h1>
        <p class="content-text mb-3 text-muted-foreground">
          {{ post.description }}
        </p>

        <div class="mb-4 flex items-center">
          <Icon
            class="mr-2 size-5 text-muted-foreground"
            name="uil:calender"
          />
          <NuxtTime
            class="mr-4 pt-0.5 text-base text-muted-foreground sm:text-lg"
            :datetime="post.publishedOn"
            v-bind="DATE_FORMAT"
          />
          <UBadge
            v-for="tag in post.tags"
            :key="tag"
            class="mr-2"
            variant="soft"
          >
            #{{ tag }}
          </UBadge>
        </div>
        <NuxtImg
          v-if="post.coverImageUrl"
          class="mb-4 w-full animate-img-loading"
          :src="post.coverImageUrl"
          :alt="`${post.title} - 封面`"
          width="600"
          height="315"
          fit="outside"
          format="webp"
          loading="eager"
          fetchpriority="high"
        />

        <hr class="my-6">

        <article class="content-text w-full [&_img]:mx-auto [&_img]:animate-img-loading [&_video]:mx-auto">
          <ContentRenderer :value="post" />
        </article>
      </div>
    </div>
  </main>
</template>
