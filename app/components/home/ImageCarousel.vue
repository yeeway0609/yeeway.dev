<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'

type CarouselImage = {
  url: string
  title?: string
  width?: number
  height?: number
}

const IMAGES: CarouselImage[] = [
  { url: '/assets/homepage-photos/1.jpeg', height: 250 },
  { url: '/assets/homepage-photos/2.jpeg', title: '東京 - 淺草寺', width: 300 },
  { url: '/assets/homepage-photos/3.jpeg' },
  { url: '/assets/homepage-photos/5.jpeg', title: '東京 - 秋葉原', width: 300, height: 250 },
  { url: '/assets/homepage-photos/4.jpeg', title: '雄中大黑', width: 250 },
  { url: '/assets/homepage-photos/6.jpeg', title: 'Moon Byul 演唱會！', height: 250 },
  { url: '/assets/homepage-photos/7.jpeg', title: '東京 - 大井賽馬場', width: 250 },
  { url: '/assets/homepage-photos/8.jpeg' },
]

const ROTATION = 1.3
const DEFAULT_SIZE = 200

const sizedImages = IMAGES.map(image => ({
  ...image,
  width: image.width ?? DEFAULT_SIZE,
  height: image.height ?? DEFAULT_SIZE,
}))

const carousel = useTemplateRef<ComponentPublicInstance>('carousel')
const overflowWidth = ref(0)

const dragConstraints = computed(() => ({ right: 0, left: -overflowWidth.value }))

useResizeObserver(carousel, () => {
  const el = unrefElement(carousel)
  if (el instanceof HTMLElement) overflowWidth.value = Math.max(0, el.scrollWidth - el.offsetWidth)
})
</script>

<template>
  <div class="hide-scrollbar w-full max-w-dvw overflow-x-hidden p-5">
    <Motion
      ref="carousel"
      as="div"
      class="flex cursor-grab items-center justify-start gap-8 will-change-transform active:cursor-grabbing"
      drag="x"
      :while-drag="{ scale: 0.95 }"
      :drag-elastic="0.2"
      :drag-constraints="dragConstraints"
      :drag-transition="{ bounceDamping: 30 }"
      :transition="{ duration: 0.2, ease: 'easeInOut' }"
    >
      <Motion
        v-for="(image, index) in sizedImages"
        :key="image.url"
        as="figure"
        class="group relative shrink-0"
        :style="{ width: `${image.width}px`, height: `${image.height}px` }"
        :initial="{ scale: 1, rotate: index % 2 === 0 ? ROTATION : -ROTATION, opacity: 0 }"
        :while-hover="{ scale: 1.1, rotate: 0, transition: { duration: 0.2 } }"
        :while-in-view="{ opacity: 1, transition: { delay: index / 100 } }"
      >
        <NuxtImg
          class="pointer-events-none size-full rounded-md object-cover"
          :src="image.url"
          :alt="image.title ?? ''"
          :width="image.width"
          :height="image.height"
          fit="outside"
          format="webp"
          loading="lazy"
        />
        <figcaption
          v-if="image.title"
          class="
            absolute inset-0 flex size-full items-end bg-linear-to-t from-black/75 via-black/0 px-3 py-2 text-sm
            font-bold opacity-0 transition-opacity duration-200 group-hover:opacity-100
          "
        >
          {{ image.title }}
        </figcaption>
      </Motion>
    </Motion>
  </div>
</template>
