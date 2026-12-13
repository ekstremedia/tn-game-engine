import { defineConfig } from 'vite'

export default defineConfig({
    build: {
        lib: { entry: { index: 'src/index.ts', terje: 'src/terje.ts' }, formats: ['es'] },
        rollupOptions: { external: ['pixi.js', 'gsap'] },
        minify: false,
    },
})
