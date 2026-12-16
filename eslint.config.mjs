import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import jsxA11y from 'eslint-plugin-jsx-a11y';

const config = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Plugin jsx-a11y sudah terdaftar oleh core-web-vitals; ambil aturannya saja agar tidak mendefinisikan ulang plugin.
  { rules: jsxA11y.flatConfigs.recommended.rules },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-empty-object-type': 'off',
      'jsx-a11y/heading-has-content': 'off',
      'jsx-a11y/label-has-associated-control': 'off',
      'jsx-a11y/no-static-element-interactions': 'off',
      'jsx-a11y/click-events-have-key-events': 'off',
      // Rule baru eslint-plugin-react-hooks v7 (bawaan eslint-config-next@16):
      // diturunkan ke warn sementara agar upgrade framework tidak mencampur
      // refactor pola effect/ref komponen. Tindak lanjut: T-086 di docs/06-TODO.md.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
    },
  },
  // Hanya AI Gateway yang boleh mengimpor SDK provider; hanya lib/db yang menyentuh DB.
  globalIgnores(['.next/**', 'node_modules/**', 'next-env.d.ts']),
]);

export default config;
