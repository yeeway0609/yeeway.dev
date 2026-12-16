<script setup lang="ts">
import type { ProjectsCollectionItem } from '@nuxt/content'

type ProjectCardProps = {
  project: ProjectsCollectionItem['items'][number]
}

type ProjectLink = {
  url: string
  title: string
  icon: string
  class?: string
}

const { project } = defineProps<ProjectCardProps>()

const links = computed<ProjectLink[]>(() =>
  [
    { url: project.awardURL, title: project.awardTitle, icon: 'tabler:trophy' },
    { url: project.articleURL, title: project.articleTitle, icon: 'tabler:book' },
    { url: project.websiteURL, title: project.websiteTitle, icon: 'bx:globe', class: '-translate-y-0.5' },
    { url: project.githubURL, title: project.githubTitle, icon: 'tabler:brand-github', class: '-translate-y-px' },
  ].flatMap(({ url, title, ...rest }) => (url ? [{ ...rest, url, title: title ?? url }] : [])),
)
</script>

<template>
  <UCard
    class="flex w-full max-w-80 flex-col sm:h-[450px] md:max-w-none"
    :ui="{ body: 'flex flex-1 flex-col gap-2 p-0 pb-6 sm:p-0 sm:pb-6' }"
  >
    <div class="relative mb-3 aspect-5/3 h-[180px] shrink-0 overflow-clip rounded-t-lg object-cover">
      <NuxtImg
        class="size-full object-cover"
        :src="project.imageURL"
        :alt="project.title"
        width="300"
        height="180"
        fit="outside"
        format="webp"
        loading="lazy"
      />
    </div>
    <div class="flex flex-col gap-1.5 px-4">
      <div class="text-base leading-none font-semibold">
        {{ project.title }}
      </div>
      <div class="text-sm text-muted-foreground">
        {{ project.description }}
      </div>
    </div>
    <div class="mt-auto space-y-2 px-4 text-sm">
      <div
        v-for="link in links"
        :key="link.icon"
        class="flex items-center gap-2 transition-colors duration-300"
      >
        <Icon
          class="size-5"
          :name="link.icon"
        />
        <NuxtLink
          :class="['cursor-pointer underline underline-offset-3 hover:text-primary', link.class]"
          :to="link.url"
          target="_blank"
        >
          {{ link.title }}
        </NuxtLink>
      </div>
    </div>
    <div class="mt-4 flex flex-wrap items-center gap-2 px-4">
      <UBadge
        v-for="tag in project.tags"
        :key="tag"
        variant="soft"
      >
        {{ tag }}
      </UBadge>
    </div>
  </UCard>
</template>
