<script setup lang="ts">
const colorMode = useColorMode()

function toggleTheme() {
  colorMode.preference = colorMode.value === 'light' ? 'dark' : 'light'
}
</script>

<template>
  <Button
    class="group relative cursor-pointer rounded-sm p-2"
    variant="ghost"
    size="icon"
    @click="toggleTheme"
  >
    <Icon
      class="absolute size-6 transition-colors group-hover:text-primary dark:hidden"
      name="heroicons:sun-solid"
    />
    <Icon
      class="absolute hidden size-6 transition-colors group-hover:text-primary dark:block"
      name="heroicons:moon-solid"
    />
    <span class="sr-only">Toggle theme</span>
  </Button>
</template>
