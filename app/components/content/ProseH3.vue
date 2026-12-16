<script setup lang="ts">
type ProseH3Props = {
  id?: string
}

defineProps<ProseH3Props>()
</script>

<template>
  <h3
    :id
    class="mt-8 mb-4 scroll-mt-28 text-xl/snug font-bold lg:scroll-mt-20"
  >
    <slot />
  </h3>
</template>
