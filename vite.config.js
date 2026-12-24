import { defineConfig } from 'vite';

// The client lives in client/. It imports the shared simulation from ../shared,
// which the server and the Node benches also use.
export default defineConfig({
  root: 'client',
  base: './', // relative paths, so the build works under a GitHub Pages sub-path
  envDir: '..', // .env files sit at the project root
  server: { port: 8794, strictPort: true, fs: { allow: ['..'] } },
  preview: { port: 8795, strictPort: true },
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022' },
});
