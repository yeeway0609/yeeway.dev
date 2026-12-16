<script setup lang="ts">
import { useScroll } from 'motion-v'

const route = useRoute()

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

// EXPLAIN: Nuxt Content 的目錄是巢狀結構（h3 在 h2 的 children 內），攤平後交給目錄元件
const tocLinks = computed(() =>
  (post.value?.body.toc?.links ?? []).flatMap(({ children = [], ...link }) => [link, ...children]),
)

const activeHeadingId = ref('')
const headingElements = shallowRef<HTMLElement[]>([])

onMounted(() => {
  headingElements.value = tocLinks.value
    .map(link => document.getElementById(link.id))
    .filter(element => element !== null)
})

useIntersectionObserver(
  headingElements,
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) activeHeadingId.value = entry.target.id
    }
  },
  { rootMargin: '-64px 0px -30% 0px' }, // EXPLAIN: 64px 是 Header 的高度
)
const { scrollYProgress } = useScroll()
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
    <BlogMobileTableOfContents
      v-if="tocLinks.length"
      :links="tocLinks"
      :active-id="activeHeadingId"
    />

    <div class="layout-container flex items-start justify-between gap-10">
      <div class="w-full max-w-3xl">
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
          <Badge
            v-for="tag in post.tags"
            :key="tag"
            class="mr-2 px-1.5 py-px text-xs font-medium"
          >
            #{{ tag }}
          </Badge>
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

      <BlogTableOfContents
        :links="tocLinks"
        :active-id="activeHeadingId"
      />
    </div>
  </main>
</template>
