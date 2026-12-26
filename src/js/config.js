// Deployment base path (e.g. "/" on Netlify, "/repo/" on GitHub Pages).
export const BASE = import.meta.env.BASE_URL;

export const href = (p = '') =>
	/^https?:\/\//.test(p) ? p : BASE + String(p).replace(/^\/+/, '');

export const prefersReducedMotion = () =>
	window.matchMedia('(prefers-reduced-motion: reduce)').matches;
