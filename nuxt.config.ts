import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({

  modules: [
    '@nuxt/content',
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxt/image',
    '@nuxt/scripts',
    '@nuxtjs/color-mode',
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    '@vueuse/nuxt',
    'motion-v/nuxt',
    'shadcn-nuxt',
  ],

  $development: {
    // ipxStatic 只在預渲染時掛 /_ipx，開發時改用即時處理的 ipx
    image: { provider: 'ipx' },
  },

  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: { lang: 'zh-TW' },
      link: [
        { rel: 'icon', href: '/logo.png' },
        { rel: 'apple-touch-icon', href: '/logo.png' },
        { rel: 'alternate', type: 'application/rss+xml', title: 'yeeway.dev', href: '/feed.xml' },
      ],
    },
  },

  css: ['~/assets/css/main.css'],

  site: {
    url: 'https://yeeway.dev',
    name: 'yeeway.dev',
  },

  colorMode: {
    classSuffix: '',
    preference: 'dark',
    fallback: 'dark',
    disableTransition: true,
  },

  content: {
    database: { type: 'd1', bindingName: 'DB' },
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
        toc: { depth: 3 },
        highlight: {
          theme: 'github-dark',
          langs: ['js', 'jsx', 'ts', 'tsx', 'vue', 'json', 'bash', 'shell', 'css', 'html', 'markdown', 'yaml'],
        },
      },
    },
  },

  runtimeConfig: {
    spotifyClientId: '',
    spotifyClientSecret: '',
    spotifyRefreshToken: '',
  },

  routeRules: {
    '/': { sitemap: { changefreq: 'yearly', priority: 1 } },
    '/blog': { sitemap: { changefreq: 'weekly', priority: 1 } },
    '/blog/**': { sitemap: { priority: 1 } },
    '/projects': { sitemap: { changefreq: 'monthly', priority: 0.9 } },
    '/about': { sitemap: { changefreq: 'monthly', priority: 0.8 } },
    '/uses': { sitemap: { changefreq: 'monthly', priority: 0.7 } },
    '/library': { sitemap: { changefreq: 'weekly', priority: 0.6 } },
  },

  sourcemap: { client: false },

  future: {
    compatibilityVersion: 5,
  },

  experimental: {
    typedPages: true,
  },
  compatibilityDate: '2026-10-01',

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: { deployConfig: true, nodeCompat: true },
    prerender: {
      // 輸出 /blog/xxx.html 而不是 /blog/xxx/index.html，避免 Workers 把網址導向加斜線的版本
      autoSubfolderIndex: false,
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  typescript: {
    // scripts/ 與 content.config.ts 不在 Nuxt 預設的任何 tsconfig 範圍內，併進 node 設定才會被型別檢查
    nodeTsConfig: {
      include: ['../scripts/**/*', '../content.config.ts'],
      compilerOptions: { types: ['node'] },
    },
  },

  eslint: {
    config: { stylistic: true },
  },

  fonts: {
    families: [
      { name: 'Nunito', provider: 'google', weights: [400, 700, 900] },
      { name: 'Commit Mono', provider: 'fontsource', weights: [400] },
    ],
  },

  icon: {
    // 只把有用到的 icon 打包進 client，避免整包 collection 塞進 Worker（約 9 MB）
    clientBundle: { scan: true },
    // 沒掃到的 icon 才在執行時從 CDN 拿
    serverBundle: 'remote',
    // 放進 base layer，才不會蓋掉 Tailwind utilities layer 的 size-*
    cssLayer: 'base',
  },

  image: {
    // EXPLAIN: build 時才產生縮圖，只有預渲染 HTML 裡出現過的圖片會被處理
    provider: 'ipxStatic',
    quality: 75,
    // /library 的 TMDB 海報在前端才渲染，不在預渲染 HTML 內，維持直接連結
    domains: ['assets.yeeway.dev'],
  },

  prerender: {
    crawlLinks: true,
    // /blog?tag=X 會被 crawler 抓到，但含 '?' 的路由不會寫入硬碟，只是白白浪費建置時間
    ignore: ['/blog?'],
    routes: ['/', '/blog', '/about', '/uses', '/projects', '/library', '/feed.xml'],
  },

  scripts: {
    registry: {
      // 要明確指定 trigger 才會全站自動載入，否則只會註冊 composable
      // proxy: false 讓 GA 直接送到 Google，不經 Worker 轉送，省請求數也保留訪客地區資訊
      googleAnalytics: { id: 'G-CCEVLQFSHY', trigger: 'onNuxtReady', proxy: false },
    },
  },

  shadcn: {
    prefix: '',
    componentDir: './app/components/ui',
  },

  sitemap: {
    zeroRuntime: true,
    exclude: ['/pages/**'],
  },
})
