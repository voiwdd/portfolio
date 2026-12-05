import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  optimizeDeps: { include: ['three', 'three/addons/geometries/RoundedBoxGeometry.js'] },
});
