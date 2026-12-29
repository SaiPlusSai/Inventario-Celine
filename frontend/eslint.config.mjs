import tseslint from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
import base from '../eslint.config.mjs'

export default tseslint.config(
  ...base,
  { files: ['src/**/*.tsx'], plugins: { 'react-hooks': hooks }, rules: hooks.configs.recommended.rules },
)
