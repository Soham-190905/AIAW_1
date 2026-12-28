import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: 'esm',
  target: 'node24',
  clean: true,
  // The shared package is TypeScript source, so it must be part of the bundle.
  noExternal: ['@event-portal/shared'],
});
