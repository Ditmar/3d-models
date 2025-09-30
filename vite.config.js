import { defineConfig } from 'vite'
import { resolve } from 'path'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
    root: '.',
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: true,
        rollupOptions: {
            input: {
                main: resolve(fileURLToPath(new URL('.', import.meta.url)), 'index.html'),
                lorenz: resolve(fileURLToPath(new URL('.', import.meta.url)), 'lorenz.html'),
                rossler: resolve(fileURLToPath(new URL('.', import.meta.url)), 'rossler.html'),
                chua: resolve(fileURLToPath(new URL('.', import.meta.url)), 'chua.html'),
                fields: resolve(fileURLToPath(new URL('.', import.meta.url)), 'fields.html'),
                nbody: resolve(fileURLToPath(new URL('.', import.meta.url)), 'nbody.html'),
            }
        }
    },
    server: {
        port: 3000,
        open: true,
        host: true
    },
    publicDir: 'public'
})