# yeeway.dev - Personal Website of Alex Su

## Tech stack

- Nuxt 4, Vue 3, TypeScript
- Nuxt Content
- Tailwind CSS v4, shadcn-vue
- Cloudflare Workers

## Development

```bash
corepack pnpm install   # Node 版本宣告在 package.json 的 devEngines，pnpm 會自動下載對應版本
cp .env.example .env    # 填入 Spotify / Notion / TMDB 金鑰

pnpm dev                # 開發伺服器
pnpm lint               # ESLint（--fix）
pnpm typecheck          # vue-tsc（含 scripts/ 與 content.config.ts）
```

## Deploy

```bash
pnpm preview            # build 後用 wrangler dev 在本機跑 Worker
pnpm deploy             # build 後部署到 Cloudflare Workers
```
