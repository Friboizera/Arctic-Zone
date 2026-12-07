import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function syncArcticZonePublishFolder(): Plugin {
  return {
    name: 'sync-arctic-zone-publish',
    apply: 'build',
    closeBundle() {
      if (process.argv.includes('--minify') && process.argv.includes('false')) {
        return;
      }
      const rootDir = process.cwd();
      const distDir = path.resolve(rootDir, 'dist');
      const publishDir = path.resolve(rootDir, 'ArcticZone_Publish');

      if (!fs.existsSync(distDir)) return;

      fs.rmSync(publishDir, { recursive: true, force: true });
      fs.cpSync(distDir, publishDir, {
        recursive: true,
        filter: (src) =>
          !src.includes(`${path.sep}aistudio`) &&
          !src.endsWith('.zip'),
      });

      for (const fileName of ['CAPA.jpg', 'Icon.jpg']) {
        const srcFile = path.resolve(rootDir, fileName);
        if (fs.existsSync(srcFile)) {
          fs.copyFileSync(srcFile, path.resolve(publishDir, fileName));
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), syncArcticZonePublishFolder()],
  build: {
    rollupOptions: {
      output: {
        entryFileNames: 'assets/game.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'assets/game.css';
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
