<script setup lang="ts">
const SOCIAL_LINKS = [
  { name: 'GitHub', href: CONTACTS.github, icon: 'tabler:brand-github', iconClass: 'size-7 sm:size-8' },
  { name: 'LinkedIn', href: CONTACTS.linkedin, icon: 'tabler:brand-linkedin', iconClass: 'size-7 sm:size-8' },
  { name: 'Instagram', href: CONTACTS.instagram, icon: 'tabler:brand-instagram', iconClass: 'size-7.5 sm:size-8.5' },
  { name: 'Discord', href: CONTACTS.discord, icon: 'mingcute:discord-line', iconClass: 'size-7 sm:size-8' },
  { name: 'Spotify', href: CONTACTS.spotify, icon: 'tabler:brand-spotify', iconClass: 'size-7 sm:size-8' },
] as const
</script>

<template>
  <main class="mb-20 flex w-full flex-col items-center pt-10 lg:pt-16">
    <HomeCoolAvatar />
    <h1 class="mt-8 flex items-center gap-2 text-center text-3xl font-extrabold tracking-wider sm:text-5xl/tight">
      Hi, I'm Alex Su
      <NuxtImg
        class="-mt-2 size-9 sm:size-12"
        src="/assets/fluent-emoji-vulcan-salute.png"
        alt="vulcan-salute"
        width="48"
        height="48"
        format="webp"
      />
    </h1>

    <section class="w-full">
      <p class="mt-4 text-center text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
        暱稱 yeeway，由網頁前端入門的全端工程師
        <br>
        時不時會數位 FOMO，但我努力跟上大時代與台北市的步調
      </p>

      <div class="mt-4 flex items-center justify-center space-x-4 lg:mt-7">
        <UTooltip
          v-for="link in SOCIAL_LINKS"
          :key="link.name"
          :text="link.name"
          :delay-duration="0"
        >
          <a
            class="text-zinc-600 transition-colors hover:text-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-200"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="link.name"
          >
            <Icon
              :name="link.icon"
              :class="link.iconClass"
            />
          </a>
        </UTooltip>
      </div>

      <div class="my-6 flex justify-center space-x-5">
        <UButton
          to="/blog"
          size="lg"
        >
          閱讀文章
        </UButton>
        <UButton
          to="/about"
          size="lg"
          color="neutral"
          variant="outline"
        >
          關於我
        </UButton>
      </div>

      <h2 class="mt-16 mb-2 flex items-center justify-center space-x-2 text-2xl font-bold">
        <Icon
          class="size-6 text-[#D8A71B]"
          name="ri:sparkling-2-fill"
        />
        <span>生活碎片</span>
        <Icon
          class="size-6 text-[#D8A71B]"
          name="ri:sparkling-2-fill"
        />
      </h2>

      <HomeImageCarousel />
    </section>
  </main>
</template>
