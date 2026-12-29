import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import packageJson from './package.json';

function buildOfflineInventory(): Plugin {
  let outDir: string;
  let workerPath: string;

  return {
    name: 'build-offline-inventory',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      workerPath = resolve(config.publicDir, 'sw.js');
    },
    async closeBundle() {
      // Inventory the finished output, including public files and any future async chunks.
      const worker = await readFile(workerPath, 'utf8');
      const entries = await readdir(outDir, { recursive: true, withFileTypes: true });
      const paths = entries
        .filter((entry) => entry.isFile())
        .map((entry) =>
          relative(outDir, resolve(entry.parentPath, entry.name)).split(sep).join('/'),
        )
        .filter((file) => file !== 'sw.js' && !file.endsWith('.map'))
        .sort();
      const files: Record<string, string> = {};
      for (const file of paths) {
        const bytes = await readFile(resolve(outDir, file));
        const url = '/' + file.split('/').map(encodeURIComponent).join('/');
        files[url] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
      }
      if (!files['/index.html']) throw new Error('Missing offline application shell');
      const inventory = JSON.stringify(files);
      const fingerprint = createHash('sha256')
        .update(worker)
        .update(inventory)
        .digest('hex')
        .slice(0, 24);
      const output = worker
        .replace('__BUILD_ID__', packageJson.version + '-' + fingerprint)
        .replace('/*__PRECACHE__*/ {}', () => inventory);
      if (!output.includes(inventory)) throw new Error('Missing precache placeholder');
      await writeFile(resolve(outDir, 'sw.js'), output);
    },
  };
}

export default defineConfig({
  plugins: [react(), buildOfflineInventory()],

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
