<script setup lang="ts">
// MDC 行內元件，用法：:rich-link[文字]{href="..." img-src="..."}
type RichLinkProps = {
  href: string
  imgSrc: string
}

const { href, imgSrc } = defineProps<RichLinkProps>()
</script>

<template>
  <UPopover
    mode="hover"
    :open-delay="300"
    :close-delay="300"
    :content="{ sideOffset: 4 }"
  >
    <a
      class="link"
      :href="href"
      target="_blank"
      rel="noopener noreferrer"
    ><slot /></a>

    <template #content>
      <img
        class="pointer-events-none aspect-video object-cover"
        :src="imgSrc"
        width="320"
        height="180"
        alt=""
      >
    </template>
  </UPopover>
</template>
