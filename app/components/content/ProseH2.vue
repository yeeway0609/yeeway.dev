<script setup lang="ts">
type ProseH2Props = {
  id?: string
}

defineProps<ProseH2Props>()
</script>

<template>
  <h2
    :id
    class="mt-8 mb-4 scroll-mt-28 text-xl/tight font-bold text-primary sm:text-2xl/tight lg:scroll-mt-20"
  >
    <slot />
  </h2>
</template>
