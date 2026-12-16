<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const NAV_ITEMS: NavigationMenuItem[] = [
  {
    label: '部落格',
    to: '/blog',
    icon: 'mingcute:pencil-fill',
    ui: { linkLeadingIcon: 'text-sky-500 dark:text-sky-400' },
  },
  {
    label: '關於我',
    to: '/about',
    icon: 'heroicons:user-solid',
    ui: { linkLeadingIcon: 'text-violet-500 dark:text-violet-400' },
  },
  {
    label: '專案作品',
    to: '/projects',
    icon: 'heroicons:command-line-solid',
    ui: { linkLeadingIcon: 'text-emerald-500 dark:text-emerald-400' },
  },
  {
    label: '愛用工具',
    to: '/uses',
    icon: 'heroicons:bolt-solid',
    ui: { linkLeadingIcon: 'text-amber-500 dark:text-amber-400' },
  },
  {
    label: '收藏清單',
    to: '/library',
    icon: 'heroicons:bookmark-solid',
    ui: { linkLeadingIcon: 'text-rose-500 dark:text-rose-400' },
  },
]
</script>

<template>
  <UHeader
    class="bg-default"
    mode="drawer"
    :menu="{ direction: 'top' }"
  >
    <template #title>
      <NuxtImg
        src="/logo.png"
        alt="Alex Su' Website"
        width="36"
        height="36"
        format="webp"
      />
    </template>

    <UNavigationMenu :items="NAV_ITEMS" />

    <template #right>
      <UColorModeButton />
    </template>

    <template #body>
      <UNavigationMenu
        :items="NAV_ITEMS"
        orientation="vertical"
      />
    </template>
  </UHeader>

  <UMain class="relative">
    <slot />
  </UMain>

  <UFooter class="border-t border-default bg-card">
    <template #left>
      <p class="text-sm text-muted">
        © 2024–2026 Alex Su. All rights reserved.
      </p>
    </template>

    <template #right>
      <UButton
        :to="`mailto:${CONTACTS.email}`"
        :label="CONTACTS.email"
        icon="heroicons:envelope"
        color="neutral"
        variant="ghost"
      />
      <UButton
        to="/feed.xml"
        target="_blank"
        label="RSS"
        icon="heroicons:rss"
        color="neutral"
        variant="ghost"
      />
    </template>
  </UFooter>
</template>
