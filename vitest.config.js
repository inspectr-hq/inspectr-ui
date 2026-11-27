import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Keep component contracts separate from the library build and Node utility tests.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/components/**/*.test.jsx'],
    setupFiles: ['tests/components/setup.js'],
    restoreMocks: true
  }
});
