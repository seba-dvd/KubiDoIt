import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const packageJson = readFileSync(new URL('./package.json', import.meta.url), 'utf8');
const { version } = JSON.parse(packageJson) as { version: string };

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The app version, shown on the „Cont” page (like „Versiune” in the mobile Profile tab).
  define: { __APP_VERSION__: JSON.stringify(version) },
});
