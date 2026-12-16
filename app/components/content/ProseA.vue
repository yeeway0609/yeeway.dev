<script setup lang="ts">
// EXPLAIN: target / rel 宣告成 props 但不往下傳，Nuxt Content 自動加上的 rel="nofollow" 就不會套用；
// 外部連結的 rel="noopener noreferrer" 由 NuxtLink 自動補上
type ProseAProps = {
  href?: string
  target?: string
  rel?: string
}

const { href = '' } = defineProps<ProseAProps>()

const isExternal = computed(() => !href.startsWith('/') && !href.startsWith('#'))
</script>

<template>
  <NuxtLink
    class="link"
    :to="href"
    :target="isExternal ? '_blank' : undefined"
  >
    <slot />
  </NuxtLink>
</template>
