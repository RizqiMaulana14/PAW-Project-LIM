import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'html'],
      include: [
        'app.js',
        '{config,controllers,middlewares,models,routes,services,utils}/**/*.js'
      ]
    }
  }
});
