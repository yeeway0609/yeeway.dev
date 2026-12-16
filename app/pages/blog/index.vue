<script setup lang="ts">
import { cn } from '~/lib/utils'

useSeoMeta({ title: '部落格' })

const route = useRoute()

const { data: posts, error } = await useAsyncData('blog-posts', async () => {
  try {
    return await queryCollection('blog')
      .order('publishedOn', 'DESC')
      .select('path', 'title', 'description', 'publishedOn', 'tags', 'coverImageUrl')
      .all()
  }
  catch (err) {
    console.error('[Blog] Failed to query blog collection:', err)
    throw err
  }
})

if (error.value) {
  throw createError({ statusCode: 500, statusMessage: '[blog] 讀取文章列表失敗', fatal: true })
}

const tags = computed(() => {
  const allTags = posts.value?.flatMap(post => post.tags) ?? []
  // EXPLAIN: 固定排序語系，避免 server 與瀏覽器預設語系不同導致 hydration mismatch
  return [...new Set(allTags)].sort((a, b) => a.localeCompare(b, 'en'))
})

// 預渲染時沒有 query，掛載後才套用 ?tag= 篩選，所以不會 hydration mismatch
const currentTag = computed(() => {
  const { tag } = route.query
  return typeof tag === 'string' && tag ? tag : undefined
})

const filteredPosts = computed(() => {
  const tag = currentTag.value
  return tag ? posts.value?.filter(post => post.tags.includes(tag)) : posts.value
})
</script>

<template>
  <main class="layout-container min-h-[calc(100vh-var(--spacing-header))] pb-20">
    <h1 class="page-title">
      部落格
    </h1>
    <p class="page-sub-title">
      記錄一些些學習筆記、生活瑣事或技術分享，佛系更新中
    </p>

    <div class="flex flex-col-reverse items-start justify-between gap-8 lg:flex-row lg:gap-16">
      <section class="flex w-full max-w-[640px] shrink-0 flex-col gap-6 sm:gap-10">
        <BlogPostCard
          v-for="(post, index) in filteredPosts"
          :key="post.path"
          v-bind="post"
          :priority="index < 2"
        />
      </section>

      <aside class="w-full lg:max-w-[330px]">
        <h3 class="mb-3 text-lg leading-none font-medium tracking-wide">
          Tags:
        </h3>
        <div class="flex flex-wrap items-center justify-start gap-2">
          <NuxtLink
            to="/blog"
            :aria-current="currentTag ? undefined : 'page'"
          >
            <Badge :class="cn('font-medium hover:bg-primary', currentTag ? 'bg-muted-foreground' : 'bg-primary')">
              All
            </Badge>
          </NuxtLink>
          <NuxtLink
            v-for="tag in tags"
            :key="tag"
            :to="{ path: '/blog', query: { tag } }"
            :aria-current="currentTag === tag ? 'page' : undefined"
          >
            <Badge :class="cn('font-medium hover:bg-primary', currentTag === tag ? 'bg-primary' : 'bg-muted-foreground')">
              #{{ tag }}
            </Badge>
          </NuxtLink>
        </div>
      </aside>
    </div>
  </main>
</template>
