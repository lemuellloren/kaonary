import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import packageJson from './package.json';

function injectServiceWorkerVersion(): Plugin {
  let outDir = 'dist';

  return {
    name: 'inject-service-worker-version',
    apply: 'build',

    configResolved(config) {
      outDir = config.build.outDir;
    },

    async closeBundle() {
      const serviceWorkerPath = resolve(outDir, 'sw.js');
      const serviceWorker = await readFile(serviceWorkerPath, 'utf8');

      const updatedServiceWorker = serviceWorker.replace(/__APP_VERSION__/g, packageJson.version);

      await writeFile(serviceWorkerPath, updatedServiceWorker);
    },
  };
}

export default defineConfig({
  plugins: [react(), injectServiceWorkerVersion()],

  server: {
    host: '127.0.0.1',
  },

  preview: {
    host: '127.0.0.1',
  },

  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
});
