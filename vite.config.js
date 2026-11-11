import { defineConfig } from 'vite';

// En GitHub Actions el sitio vive en https://novuweb.github.io/nuestra-casa/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/nuestra-casa/' : '/',
  build: { chunkSizeWarningLimit: 1500 },
});
