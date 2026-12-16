<script setup lang="ts">
// MDC 行內元件，用法：:rich-link[文字]{href="..." img-src="..."}
type RichLinkProps = {
  href: string
  imgSrc: string
}

const { href, imgSrc } = defineProps<RichLinkProps>()
</script>

<template>
  <HoverCard
    :open-delay="300"
    :close-delay="300"
  >
    <HoverCardTrigger as-child>
      <a
        class="link"
        :href="href"
        target="_blank"
        rel="noopener noreferrer"
      ><slot /></a>
    </HoverCardTrigger>

    <HoverCardContent
      class="overflow-hidden p-0"
      :side-offset="4"
    >
      <img
        class="pointer-events-none aspect-video object-cover"
        :src="imgSrc"
        width="320"
        height="180"
        alt=""
      >
    </HoverCardContent>
  </HoverCard>
</template>
