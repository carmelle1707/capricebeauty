import { createConfig } from '@caprice/config/eslint';

export default createConfig({
  tsconfigRootDir: import.meta.dirname,
  ignores: ['src/generated/**'],
});
