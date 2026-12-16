# Coding Style

## `<script setup>` 宣告順序

依下列順序排列；原則是「被用到的東西寫在前面」，只有 `function` 宣告因為會提升，統一放後面。

1. `import`
2. `type`
3. `defineProps` / `defineEmits` / `defineModel`（props 預設值用到的常數例外，放在 props 前面）
4. 常數（全大寫、不會變的值）
5. composable（`useRoute`、`useScroll`、`useClipboard`、`createReusableTemplate` 等）
6. 資料載入（`useFetch`、`useAsyncData`）與緊接的錯誤處理
7. SEO（`useSeoMeta`、`useHead`），放在它依賴的資料或 computed 之後
8. 狀態（`ref`、`useTemplateRef`）
9. `computed`
10. 函式（`function` 宣告）
11. 監聽（`watch`、`watchDebounced`、`useResizeObserver`）
12. 生命週期（`onMounted` 等）
