<script setup lang="ts">
type NavRoute = {
  readonly title: string
  readonly href: string
  readonly icon: string
  readonly iconClass: string
}

const ROUTES: readonly NavRoute[] = [
  { title: '部落格', href: '/blog', icon: 'mingcute:pencil-fill', iconClass: 'text-sky-500 dark:text-sky-400' },
  { title: '關於我', href: '/about', icon: 'heroicons:user-solid', iconClass: 'text-violet-500 dark:text-violet-400' },
  {
    title: '專案作品',
    href: '/projects',
    icon: 'heroicons:command-line-solid',
    iconClass: 'text-emerald-500 dark:text-emerald-400',
  },
  { title: '愛用工具', href: '/uses', icon: 'heroicons:bolt-solid', iconClass: 'text-amber-500 dark:text-amber-400' },
  {
    title: '收藏清單',
    href: '/library',
    icon: 'heroicons:bookmark-solid',
    iconClass: 'text-rose-500 dark:text-rose-400',
  },
]

const isMenuOpen = ref(false)
</script>

<template>
  <div class="flex min-h-dvh flex-col items-center">
    <header
      class="
        sticky top-0 z-50 flex h-header w-full items-center justify-center border-b-[0.5px]
        bg-background/70 py-3 shadow-md backdrop-blur-md
      "
    >
      <div class="layout-container flex items-center justify-between">
        <NuxtLink
          class="cursor-pointer"
          to="/"
        >
          <NuxtImg
            src="/logo.png"
            alt="Alex Su' Website"
            width="36"
            height="36"
            format="webp"
          />
        </NuxtLink>

        <nav class="hidden gap-x-6 sm:flex">
          <NuxtLink
            v-for="route in ROUTES"
            :key="route.href"
            class="flex cursor-pointer items-center bg-transparent text-sm hover:text-primary"
            :to="route.href"
          >
            <Icon
              class="mr-1.5 size-4"
              :class="route.iconClass"
              :name="route.icon"
            /> {{ route.title }}
          </NuxtLink>
        </nav>
        <div class="hidden sm:flex sm:gap-3">
          <ThemeSwitch />
        </div>

        <div class="sm:hidden">
          <Sheet v-model:open="isMenuOpen">
            <SheetTrigger class="block">
              <Icon
                class="size-8"
                name="heroicons:bars-3"
              />
              <span class="sr-only">Open menu</span>
            </SheetTrigger>
            <SheetContent class="flex w-[270px] flex-col p-4 [&>button]:hidden">
              <SheetTitle class="sr-only">
                Mobile menu
              </SheetTitle>
              <div class="flex justify-between">
                <ThemeSwitch />
                <SheetClose>
                  <Icon
                    class="size-7 transition-colors hover:text-primary active:text-primary"
                    name="heroicons:x-mark"
                  />
                  <span class="sr-only">Close menu</span>
                </SheetClose>
              </div>
              <nav class="mt-5 flex flex-col gap-8 px-1">
                <NuxtLink
                  v-for="route in ROUTES"
                  :key="route.href"
                  class="flex items-center"
                  :to="route.href"
                  @click="isMenuOpen = false"
                >
                  <Icon
                    class="mr-1.5 size-4"
                    :class="route.iconClass"
                    :name="route.icon"
                  /> {{ route.title }}
                </NuxtLink>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
    <div class="relative w-full grow">
      <slot />
    </div>
    <footer class="w-full border-t border-border">
      <div class="layout-container flex flex-col gap-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:py-6">
        <div>
          <p>
            Contact me:&nbsp;
            <a
              class="text-primary transition duration-300"
              :href="`mailto:${CONTACTS.email}`"
            >
              {{ CONTACTS.email }}
            </a>
          </p>
          <p>
            RSS:&nbsp;
            <a
              class="text-primary transition duration-300"
              href="/feed.xml"
              target="_blank"
            >/feed.xml</a>
          </p>
        </div>

        <p class="text-sm text-muted-foreground">
          © 2024–2026 Alex Su. All rights reserved.
        </p>
      </div>
    </footer>
  </div>
</template>
