<script setup lang="ts">
type BlogPostCardProps = {
  path: string
  title: string
  description: string
  publishedOn: string | Date
  tags: string[]
  coverImageUrl?: string | null
  priority?: boolean
}

const {
  path,
  title,
  description,
  publishedOn,
  tags,
  coverImageUrl,
  priority = false,
} = defineProps<BlogPostCardProps>()

const DESCRIPTION_MAX_LENGTH = 100

const excerpt = computed(() =>
  description.length > DESCRIPTION_MAX_LENGTH ? `${description.substring(0, DESCRIPTION_MAX_LENGTH)}......` : description,
)
</script>

<template>
  <NuxtLink
    class="@container flex min-h-48 w-full cursor-pointer flex-col overflow-clip rounded-lg border bg-card text-card-foreground shadow-xs transition-transform hover:scale-105 sm:flex-row"
    :title="`Post: ${title}`"
    :to="path"
  >
    <div class="w-full shrink-0 sm:max-w-80">
      <NuxtImg
        class="size-full max-h-[180px] animate-img-loading object-cover sm:max-h-none"
        :src="coverImageUrl ?? DEFAULT_COVER_IMAGE"
        :alt="`${title} - 封面`"
        width="300"
        height="200"
        fit="outside"
        format="webp"
        :loading="priority ? 'eager' : 'lazy'"
        :fetchpriority="priority ? 'high' : 'auto'"
      />
    </div>

    <div class="flex w-full flex-col p-4 sm:p-5">
      <h3 class="mb-2 text-xl font-semibold">
        {{ title }}
      </h3>
      <p class="mb-3 text-sm text-muted-foreground">
        {{ excerpt }}
      </p>
      <div class="mt-auto flex items-center">
        <NuxtTime
          class="mt-0.5"
          :datetime="publishedOn"
          v-bind="DATE_FORMAT"
        />
        <span class="mx-2.5 text-[8px]">•</span>
        <div class="flex">
          <Badge
            v-for="tag in tags"
            :key="tag"
            class="mr-2 font-medium hover:bg-primary"
          >
            #{{ tag }}
          </Badge>
        </div>
      </div>
    </div>
  </NuxtLink>
</template>
