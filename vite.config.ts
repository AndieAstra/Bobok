import { defineConfig } from 'vite';
import glsl from 'vite-plugin-glsl';

export default defineConfig({
  // GitHub Pages hub: https://mark-e-mark-1.github.io/Mark-e-Mark/3d-frogger/
  base: '/Mark-e-Mark/3d-frogger/',
  plugins: [glsl()],
  assetsInclude: ['**/*.glb']
})
