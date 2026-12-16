<script setup lang="ts">
type ProsePreProps = {
  code?: string
  language?: string | null
  filename?: string | null
  highlights?: number[]
  meta?: string | null
  class?: string | null
}

const { code = '', language, filename, class: className } = defineProps<ProsePreProps>()

const ICON_MAP: Readonly<Record<string, string>> = {
  html: 'lineicons:code-1',
  css: 'lineicons:css3',
  js: 'lineicons:javascript',
  ts: 'lineicons:typescript',
  jsx: 'lineicons:react',
  tsx: 'lineicons:react',
  json: 'codicon:json',
  md: 'lineicons:markdown',
  markdown: 'lineicons:markdown',
}
const DEFAULT_ICON = 'lineicons:code-1'

const icon = computed(() => (language && ICON_MAP[language]) || DEFAULT_ICON)

const { copy, copied } = useClipboard({ copiedDuring: 2000 })

async function handleCopy() {
  try {
    await copy(code)
  }
  catch (error) {
    console.error('[ProsePre] Failed to copy code:', error)
  }
}
</script>

<template>
  <div class="my-3 overflow-clip rounded-xl border border-[#313131]">
    <div class="flex items-center border-b border-[#313131] bg-[#262626] px-4 py-1.5 text-gray-300">
      <Icon
        :name="icon"
        class="mr-2 size-4"
      />
      <span class="text-xs leading-none sm:text-sm">{{ filename }}</span>
      <button
        type="button"
        class="ml-auto flex size-6 cursor-pointer items-center justify-center rounded-sm hover:bg-gray-500/50"
        :aria-label="copied ? '已複製' : '複製程式碼'"
        @click="handleCopy"
      >
        <Icon
          class="size-3.5"
          :name="copied ? 'tabler:check' : 'tabler:copy'"
        />
      </button>
    </div>
    <pre
      :class="[className, 'overflow-x-auto overflow-y-clip overscroll-x-contain overscroll-y-auto bg-[#24292e] px-4 py-3 text-sm text-[#e1e4e8] sm:text-base [&_.line]:block']"
    ><slot /></pre>
  </div>
</template>
