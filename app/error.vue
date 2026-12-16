<script setup lang="ts">
import type { NuxtError } from '#app'

type ErrorPageProps = {
  error: NuxtError
}

const { error } = defineProps<ErrorPageProps>()

const statusCode = computed(() => error.status ?? error.statusCode ?? 500)
const isNotFound = computed(() => statusCode.value === 404)
const errorMessage = computed(() =>
  isNotFound.value ? '找不到這個頁面' : (error.statusText ?? error.statusMessage ?? '發生了一些錯誤'),
)

useSeoMeta({
  title: () => `${statusCode.value} ${errorMessage.value}`,
})

function handleGoHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <NuxtLayout>
    <main class="flex min-h-[calc(100vh-var(--spacing-header))] w-full flex-col items-center justify-center px-5 text-center">
      <h1 class="text-5xl/tight font-bold sm:text-7xl/tight">
        {{ statusCode }}
      </h1>
      <p class="mt-5 mb-10 text-muted-foreground">
        {{ errorMessage }}
      </p>
      <Button
        class="cursor-pointer"
        @click="handleGoHome"
      >
        回到首頁
      </Button>
    </main>
  </NuxtLayout>
</template>
