import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    // Nur die klassischen Hook-Regeln, nicht das volle React-Compiler-Regelwerk
    // aus reactHooks.configs.recommended — dieses Projekt nutzt den Compiler nicht.
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/server/**/*.ts', 'src/macos/**/*.ts', 'scripts/**/*.mjs', 'test/**/*.ts', 'vite.config.ts'],
    languageOptions: { globals: globals.node },
  },
)
