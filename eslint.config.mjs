// @ts-check
import betterTailwindcss from 'eslint-plugin-better-tailwindcss'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  {
    ignores: ['app/components/ui/**'],
  },
  {
    files: ['**/*.{ts,vue}'],
    plugins: { 'better-tailwindcss': betterTailwindcss },
    settings: {
      'better-tailwindcss': {
        entryPoint: 'app/assets/css/main.css',
        callees: ['cn', 'cva', 'clsx'],
      },
    },
    rules: {
      ...betterTailwindcss.configs['recommended-warn']?.rules,
      'better-tailwindcss/no-unknown-classes': 'off',
      'better-tailwindcss/enforce-consistent-line-wrapping': 'off',
    },
  },
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      'func-style': ['error', 'declaration'],
      'prefer-template': 'error',
      '@stylistic/object-curly-newline': ['error', {
        ImportDeclaration: 'never',
        ExportDeclaration: { consistent: true },
        ObjectExpression: { consistent: true },
        ObjectPattern: { consistent: true },
      }],
      '@stylistic/max-len': ['warn', {
        code: 120,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
        ignoreUrls: true,
        ignorePattern: String.raw`^\s*(import\s|(<\w[\w.-]*\s+)?:?class=")`,
      }],
    },
  },
)
