import { defineConfig, loadEnv } from 'vite';
import { staticPages } from './scripts/static-pages.js';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');
	const hmrPort = env.VITE_HMR_CLIENT_PORT
		? Number(env.VITE_HMR_CLIENT_PORT)
		: undefined;

	return {
		// Set VITE_BASE=/repo-name/ when deploying to a GitHub Pages project site.
		base: env.VITE_BASE || '/',
		appType: 'spa',
		plugins: [staticPages()],
		server: {
			host: '0.0.0.0',
			port: 3000,
			allowedHosts: true,
			hmr: hmrPort ? { clientPort: hmrPort } : undefined,
		},
		preview: { host: '0.0.0.0', port: 4173 },
		build: { target: 'es2020', cssCodeSplit: false },
	};
});
