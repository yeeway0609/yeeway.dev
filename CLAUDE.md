# Project coding standards

## Vue / Nuxt

- In `app/`, rely on Nuxt auto-imports (Vue APIs, composables, components, `shared/utils`); do not import them manually
- In `server/`, auto-imports are off: import from `h3`, `nitropack/runtime` and `#shared/utils/*` explicitly
- Define props with `defineProps<ComponentNameProps>()`, declaring the type with the `type` keyword
- Keep SSR / prerender safe: put browser-only code in `onMounted`, `<ClientOnly>` or `.client` plugins
- Use shadcn-vue (`app/components/ui`) for UI primitives


## Error Handling

- Handle page errors with `createError` and `app/error.vue`
- Always log errors with contextual information
