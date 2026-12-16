<script setup lang="ts">
import { cn } from '~/lib/utils'
import type { TocLink } from '~/components/blog/TableOfContents.vue'

type MobileTableOfContentsProps = {
  links: TocLink[]
  activeId: string
}

const { links, activeId } = defineProps<MobileTableOfContentsProps>()

const isOpen = ref(false)
const container = useTemplateRef('container')

onClickOutside(container, () => {
  isOpen.value = false
})

const activeIndex = computed(() => links.findIndex(link => link.id === activeId))
const activeLink = computed(() => links[activeIndex.value])
</script>

<template>
  <div
    ref="container"
    class="sticky top-header z-40 border-b bg-background/80 backdrop-blur-md lg:hidden"
  >
    <button
      type="button"
      class="layout-container flex w-full cursor-pointer items-center gap-2 py-2.5 text-sm"
      :aria-expanded="isOpen"
      aria-controls="mobile-toc"
      @click="isOpen = !isOpen"
    >
      <Icon
        name="quill:list"
        class="size-4 shrink-0"
      />
      <span class="truncate">{{ activeLink?.text ?? '目錄' }}</span>
      <span
        v-if="activeLink"
        class="ml-auto shrink-0 text-xs text-muted-foreground"
      >
        {{ activeIndex + 1 }}/{{ links.length }}
      </span>
      <Icon
        name="tabler:chevron-down"
        :class="cn('size-4 shrink-0 transition-transform', !activeLink && 'ml-auto', isOpen && 'rotate-180')"
      />
    </button>

    <nav
      v-show="isOpen"
      id="mobile-toc"
      class="layout-container max-h-[60vh] overflow-y-auto pb-3"
    >
      <a
        v-for="link in links"
        :key="link.id"
        :class="cn(
          'block py-1.5 text-sm text-muted-foreground hover:text-foreground',
          link.depth === 3 && 'pl-4',
          link.id === activeId && 'text-primary',
        )"
        :href="`#${link.id}`"
        @click="isOpen = false"
      >
        {{ link.text }}
      </a>
    </nav>
  </div>
</template>
