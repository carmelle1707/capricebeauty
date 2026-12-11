import { config as loadEnv } from 'dotenv';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Base de test dédiée (.env.test), sinon variables déjà présentes (CI).
loadEnv({ path: '.env.test', quiet: true });

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    // Les tests d'intégration partagent une même base : exécution séquentielle.
    fileParallelism: false,
    testTimeout: 15_000,
    // Le démarrage de l'application (Nest + argon2) peut être lent quand le build web
    // tourne en parallèle sur une machine modeste.
    hookTimeout: 60_000,
  },
  // SWC conserve les métadonnées de décorateurs indispensables à l'injection NestJS.
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
