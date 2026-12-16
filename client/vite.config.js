import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
	plugins: [react()],
	base: '/online-store-suai/',
	server: {
		host: true, // доступ со смартфона в локальной сети
		port: 5173,
		proxy: {
			'/api': { target: 'http://localhost:5000', changeOrigin: true },
		},
	},
	build: { outDir: 'dist' },
})
