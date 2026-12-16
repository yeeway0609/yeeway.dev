<script setup lang="ts">
import { cn } from '~/lib/utils'

export type TocLink = {
  id: string
  depth: number
  text: string
}

type TableOfContentsProps = {
  links: TocLink[]
  activeId: string
}

const { links, activeId } = defineProps<TableOfContentsProps>()
</script>

<template>
  <nav class="sticky top-header z-10 hidden max-h-[calc(100vh-var(--spacing-header))] w-60 shrink-0 list-none overflow-y-auto py-6 lg:block">
    <div class="flex text-xl">
      <Icon
        name="quill:list"
        class="mr-1 mb-2 size-7"
      />
      <span>目錄</span>
    </div>
    <a
      v-for="link in links"
      :key="link.id"
      :class="cn(
        'mb-2 block text-base text-muted-foreground hover:text-foreground',
        link.depth === 3 && 'ml-4 text-sm',
        link.id === activeId && 'text-primary',
      )"
      :href="`#${link.id}`"
    >
      {{ link.text }}
    </a>
    <a
      class="flex items-center text-base text-muted-foreground hover:text-foreground"
      href="#"
    >
      <Icon
        name="icon-park-outline:arrow-circle-up"
        class="mr-1.5 size-4.5"
      />
      <span class="-mb-px">回到頂端</span>
    </a>
  </nav>
</template>
