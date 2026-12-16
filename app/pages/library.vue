<script setup lang="ts">
import type { LocationQueryValue } from 'vue-router'

useSeoMeta({ title: '收藏清單' })

const route = useRoute()

const { data: items, error } = await useAsyncData('library-items', async () => {
  try {
    return await queryCollection('library')
      .select('notionId', 'title', 'type', 'rating', 'imageUrl', 'releaseDate', 'externalUrl')
      .order('releaseDate', 'DESC')
      .order('title', 'ASC')
      .all()
  }
  catch (err) {
    console.error('[Library] Failed to query library collection:', err)
    throw err
  }
}, { default: () => [] })

if (error.value) {
  throw createError({ statusCode: 500, statusMessage: '[library] 讀取 content/library.csv 失敗', fatal: true })
}

function getFirstValue(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? undefined
}

// 預渲染時沒有 query，掛載後才套用篩選，所以不會 hydration mismatch
const filters = computed(() => {
  const typeParam = getFirstValue(route.query.type)?.toLowerCase()
  const ratingParam = getFirstValue(route.query.rating)

  return {
    type: LIBRARY_TYPE_VALUES.find(value => value === typeParam) ?? 'tv',
    rating: RATING_OPTIONS.find(option => option.value === ratingParam)?.value,
    title: getFirstValue(route.query.title) ?? '',
  }
})

const RATING_LABELS: ReadonlyMap<string, string> = new Map(RATING_OPTIONS.map(option => [option.value, option.label]))

const filteredItems = computed(() => {
  const { type, rating, title } = filters.value
  const ratingFilter = rating === undefined ? undefined : Number(rating)
  const keyword = title.toLowerCase()

  return (items.value ?? []).filter((item) => {
    const matchesType = item.type === type
    const matchesRating = ratingFilter === undefined || item.rating === ratingFilter
    const matchesTitle = !keyword || item.title.toLowerCase().includes(keyword)
    return matchesType && matchesRating && matchesTitle
  })
})
</script>

<template>
  <main class="layout-container pb-20">
    <h1 class="page-title">
      收藏清單
    </h1>
    <p class="page-sub-title">
      評價我看過或讀過的影視及書籍（好的壞的都有）
    </p>

    <LibraryToolbar
      :type="filters.type"
      :rating="filters.rating"
      :title="filters.title"
    />
    <div
      v-if="filteredItems.length === 0"
      class="flex items-center justify-center py-12 text-center"
    >
      <p class="text-lg text-muted-foreground">
        No items
      </p>
    </div>

    <ul
      v-else
      class="mt-6 grid grid-cols-3 gap-4 md:grid-cols-6 md:gap-6"
    >
      <li
        v-for="work in filteredItems"
        :key="work.notionId"
      >
        <a
          class="group relative grid aspect-2/3 place-items-center overflow-clip rounded-lg border bg-muted p-2 shadow-sm"
          :href="work.externalUrl ?? undefined"
          target="_blank"
          rel="noopener noreferrer"
        >
          <NuxtImg
            v-if="work.imageUrl"
            class="absolute size-full object-cover"
            :src="work.imageUrl"
            :alt="work.title"
            width="120"
            height="180"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
          <span>{{ work.title }}</span>

          <Badge
            class="absolute top-1 left-1 px-1.5 text-xs sm:top-2 sm:left-2"
            variant="secondary"
          >
            {{ RATING_LABELS.get(String(work.rating)) ?? work.rating }}
          </Badge>

          <Badge
            v-if="work.releaseDate"
            class="absolute right-2 bottom-2 text-xs opacity-0 transition-opacity group-hover:opacity-100"
            variant="secondary"
          >
            {{ work.releaseDate }}<Icon
              class="ml-1 size-3"
              name="mingcute:arrow-right-up-fill"
            />
          </Badge>
        </a>
      </li>
    </ul>
  </main>
</template>
