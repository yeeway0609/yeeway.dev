<script setup lang="ts">
const AVATAR_URL = '/assets/avatar-cartoon.png'
const POLL_INTERVAL = 5_000
const MARQUEE_MAX_WIDTH = 240 // 對應 max-w-60

const AUDIO_BARS = [
  createAudioBar('M6 6v11', 'M6 10v3', 1.5),
  createAudioBar('M10 3v18', 'M10 9v5', 1),
  createAudioBar('M14 8v7', 'M14 6v11', 0.8),
  createAudioBar('M18 5v13', 'M18 7v9', 1.5),
]

const [DefineTrackLink, ReuseTrackLink] = createReusableTemplate()

// 只在 client 抓，避免 prerender 時把當下的播放狀態烤進 HTML
const { data: nowPlaying, refresh } = useFetch('/api/now-playing', {
  key: 'now-playing',
  server: false,
  immediate: false,
})

const visibility = useDocumentVisibility()
const { pause, resume } = useIntervalFn(() => refresh(), POLL_INTERVAL, {
  immediate: false,
  immediateCallback: true,
})

const contentRef = useTemplateRef('content')
const needsScroll = ref(false)

function createAudioBar(d: string, peak: string, duration: number) {
  return {
    d,
    variants: {
      normal: { d },
      animate: {
        d: [d, peak, d],
        transition: { duration, repeat: Number.POSITIVE_INFINITY },
      },
    },
  }
}

watch(visibility, (state) => {
  if (state === 'visible') resume()
  else pause()
})

useResizeObserver(contentRef, ([entry]) => {
  if (entry) needsScroll.value = entry.target.scrollWidth > MARQUEE_MAX_WIDTH
})

onMounted(() => {
  if (visibility.value === 'visible') resume()
})
</script>

<template>
  <div>
    <DefineTrackLink>
      <a
        ref="content"
        :class="[
          'inline-block shrink-0 whitespace-nowrap',
          nowPlaying?.url && 'underline decoration-muted-foreground/50 underline-offset-2',
        ]"
        :href="nowPlaying?.url"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span class="font-semibold">{{ nowPlaying?.artist }}</span> - {{ nowPlaying?.title }}
      </a>
    </DefineTrackLink>

    <NuxtImg
      class="mx-auto size-32 shrink-0 rounded-full border-2 border-border object-cover"
      :src="AVATAR_URL"
      alt="Alex Su"
      width="128"
      height="128"
      format="webp"
      preload
      fetchpriority="high"
    />

    <div class="mt-2 flex items-center justify-center gap-1.5 text-xs">
      <svg
        :class="{ 'text-muted-foreground': !nowPlaying?.title }"
        fill="none"
        height="16"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        viewBox="0 0 24 24"
        width="16"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M2 10v3" />
        <Motion
          v-for="bar in AUDIO_BARS"
          :key="bar.d"
          as="path"
          :d="bar.d"
          :variants="bar.variants"
          :animate="nowPlaying?.isPlaying ? 'animate' : 'normal'"
        />
        <path d="M22 10v3" />
      </svg>
      <div
        v-if="nowPlaying?.title"
        :class="['relative max-w-60', needsScroll && 'marquee-fade-edges']"
      >
        <div
          v-if="needsScroll"
          class="flex flex-row gap-(--gap) overflow-hidden [--duration:16s] [--gap:2rem]"
        >
          <div
            v-for="i in 2"
            :key="i"
            class="flex shrink-0 animate-marquee flex-row justify-around gap-(--gap)"
          >
            <ReuseTrackLink />
          </div>
        </div>
        <ReuseTrackLink v-else />
      </div>
      <span
        v-else
        class="text-muted-foreground"
      >目前沒在聽</span>
    </div>
  </div>
</template>
