import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works from any folder, including a GitHub Pages subpath.
export default defineConfig({ base: './', plugins: [react()] })
