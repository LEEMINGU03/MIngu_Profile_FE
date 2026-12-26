import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // relative paths so the build also works from a sub-folder
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: ['index.html', 'admin.html'],
      output: {
        // keep three.js and the 3D helpers in their own cacheable chunk
        manualChunks: { three: ['three'], r3f: ['@react-three/fiber'], fx: ['postprocessing', '@react-three/postprocessing'] },
      },
    },
  },
})
