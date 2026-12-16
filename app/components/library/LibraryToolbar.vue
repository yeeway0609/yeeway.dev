<script setup lang="ts">
import type { AcceptableValue } from 'reka-ui'
import type { LibraryType } from '#shared/utils/constants'

type LibraryToolbarProps = {
  type: LibraryType
  /** RATING_OPTIONS 的 value；undefined 代表不限評分 */
  rating?: string
  title: string
}

const props = defineProps<LibraryToolbarProps>()

const route = useRoute()
const router = useRouter()

const titleInput = ref(props.title)

// reka-ui 的 SelectValue 要等選單項目掛載後才知道 label，SSR 時會是空的，所以自己算
const ratingLabel = computed(() => RATING_OPTIONS.find(option => option.value === props.rating)?.label ?? '不限評分')

function handleTypeChange(value: string | number) {
  router.push({ query: { ...route.query, type: String(value), rating: undefined } })
}

function handleRatingChange(value: AcceptableValue) {
  router.push({ query: { ...route.query, rating: value === 'all' ? undefined : String(value) } })
}

// 網址從外部改變時（上一頁、hydration 後套用 query）同步輸入框
// 只在 trim 後不同時覆寫，避免打字停頓時把尾端空白吃掉
watch(() => props.title, (title) => {
  if (titleInput.value.trim() !== title) titleInput.value = title
})

watchDebounced(titleInput, (value) => {
  const title = value.trim()
  if (title === props.title) return
  router.replace({ query: { ...route.query, title: title || undefined } })
}, { debounce: 300 })
</script>

<template>
  <div class="flex w-full flex-wrap items-center justify-between gap-4">
    <div class="flex flex-wrap items-center gap-4">
      <Tabs
        :model-value="type"
        @update:model-value="handleTypeChange"
      >
        <TabsList>
          <TabsTrigger
            v-for="option in LIBRARY_TYPE_OPTIONS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Select
        :model-value="rating ?? 'all'"
        @update:model-value="handleRatingChange"
      >
        <SelectTrigger
          class="w-30 text-xs"
          aria-label="評分篩選"
        >
          <SelectValue>{{ ratingLabel }}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            不限評分
          </SelectItem>
          <SelectItem
            v-for="option in RATING_OPTIONS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <Input
      class="max-w-60"
      type="search"
      placeholder="Search by title..."
      aria-label="Search by title"
      :model-value="titleInput"
      @update:model-value="titleInput = String($event)"
    />
  </div>
</template>
