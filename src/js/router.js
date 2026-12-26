// History-API router: keeps one document alive so the audio dock never reloads.
import { BASE } from './config.js';

export function parseLocation(loc = window.location) {
	let p = loc.pathname.startsWith(BASE)
		? loc.pathname.slice(BASE.length)
		: loc.pathname.replace(/^\//, '');
	p = p.replace(/index\.html$/, '').replace(/\/+$/, '');
	if (p === '') return { name: 'home' };
	if (p === 'writings') return { name: 'writings' };
	if (p === 'listen') return { name: 'listen' };
	if (p === 'about') return { name: 'about' };
	const poem = p.match(/^writings\/([a-z0-9-]+)$/);
	if (poem) return { name: 'poem', slug: poem[1] };
	return { name: 'notfound' };
}

export function createRouter(onRoute) {
	const go = url => {
		history.pushState({}, '', url);
		onRoute(parseLocation(), { type: 'push' });
	};

	document.addEventListener('click', e => {
		if (
			e.defaultPrevented ||
			e.button !== 0 ||
			e.metaKey ||
			e.ctrlKey ||
			e.shiftKey ||
			e.altKey
		)
			return;
		const a = e.target.closest('a[href]');
		if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
		const url = new URL(a.href, window.location.href);
		if (url.origin !== window.location.origin || !url.pathname.startsWith(BASE))
			return;
		if (/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith('.html'))
			return;
		if (
			url.hash &&
			url.pathname === window.location.pathname &&
			url.search === window.location.search
		)
			return;
		e.preventDefault();
		if (url.href !== window.location.href)
			go(url.pathname + url.search + url.hash);
	});

	window.addEventListener('popstate', () =>
		onRoute(parseLocation(), { type: 'pop' }),
	);

	return { start: () => onRoute(parseLocation(), { type: 'initial' }), go };
}
