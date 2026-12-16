<script setup lang="ts">
// Markdown 用法：![說明文字](圖片網址){width="600" height="400"}
type ProseImgProps = {
  src?: string
  alt?: string
  width?: string | number
  height?: string | number
}

const DEFAULT_MAX_SIZE = 768

const { src = '', alt = '', width = DEFAULT_MAX_SIZE, height = DEFAULT_MAX_SIZE } = defineProps<ProseImgProps>()

const style = computed(() => ({ maxWidth: `${width}px`, maxHeight: `${height}px` }))
</script>

<template>
  <figure
    v-if="src"
    class="group relative mx-auto"
    :style
  >
    <NuxtImg
      class="size-full object-cover"
      :style
      :src
      :alt
      :width
      :height
      fit="inside"
      format="webp"
      loading="lazy"
      decoding="async"
    />
    <Badge
      v-if="alt"
      class="absolute bottom-2 left-2 bg-slate-900 text-sm font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-slate-900"
    >
      <figcaption>{{ alt }}</figcaption>
    </Badge>
  </figure>
</template>
