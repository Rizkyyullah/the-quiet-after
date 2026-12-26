import 'lenis/dist/lenis.css';
import '../css/main.css';

import { getSite, getPoems, getAmbientTracks } from './data.js';
import { audio } from './audio-manager.js';
import { renderHeader, setActiveNav, closeMenu } from './navigation.js';
import { renderFooter } from './footer.js';
import { mountDock } from './ambient-dock.js';
import { createRouter } from './router.js';
import {
	initSmoothScroll,
	scrollToTop,
	scrollToElement,
} from './smooth-scroll.js';
import { metaFor, headTags } from './meta.js';
import { BASE } from './config.js';
import { pageIn, pageOut } from './motion-fx.js';
import * as home from './pages/home.js';
import * as writings from './pages/writings.js';
import * as poem from './pages/poem.js';
import * as listen from './pages/listen.js';
import * as about from './pages/about.js';
import * as notfound from './pages/notfound.js';

const pages = { home, writings, poem, listen, about, notfound };
const main = document.getElementById('main');
const announcer = document.getElementById('route-announcer');
let cleanup = null;
let navToken = 0;

function errorView() {
	return `<section class="shell flex min-h-[80svh] flex-col justify-center py-40" data-testid="load-error">
    <p class="eyebrow">Something went quiet</p>
    <h1 class="mt-6 font-serif text-5xl font-light text-soft">The archive could not be opened.</h1>
    <p class="mt-6 max-w-md text-ash">Please check your connection and refresh the page.</p>
  </section>`;
}

function applyMeta(meta, site) {
	document.head.querySelectorAll('[data-seo]').forEach(n => n.remove());
	document.head.insertAdjacentHTML('beforeend', headTags(meta, site, BASE));
}

async function onRoute(route, { type }) {
	const token = ++navToken;
	if (type !== 'initial') await pageOut(main);
	if (token !== navToken) return;

	cleanup?.();
	cleanup = null;
	closeMenu();
	setActiveNav(route.name);

	try {
		const result = await pages[route.name].render(main, {
			route,
			params: new URLSearchParams(window.location.search),
		});
		if (token !== navToken) {
			result?.();
			return;
		}
		cleanup = typeof result === 'function' ? result : null;
		const [site, poems] = await Promise.all([getSite(), getPoems()]);
		const known =
			route.name !== 'poem' || poems.some(p => p.slug === route.slug);
		const meta = metaFor(known ? route.name : 'notfound', {
			site,
			poems,
			slug: route.slug,
		});
		applyMeta(meta, site);
		if (type !== 'initial') announcer.textContent = meta.title;
	} catch (err) {
		console.error('[route]', err);
		main.innerHTML = errorView();
	}

	const hash =
		window.location.hash &&
		document.getElementById(window.location.hash.slice(1));
	if (hash) scrollToElement(hash);
	else if (type !== 'initial') scrollToTop();
	if (type !== 'initial') main.focus({ preventScroll: true });
	pageIn(main);
}

// In-page anchors (e.g. skip link) scroll smoothly instead of jumping.
document.addEventListener('click', e => {
	const a = e.target.closest('a[href^="#"]');
	if (!a) return;
	const target = document.getElementById(a.getAttribute('href').slice(1));
	if (!target) return;
	e.preventDefault();
	scrollToElement(target, 0);
	target.focus({ preventScroll: true });
});

async function boot() {
	initSmoothScroll();
	try {
		const [site, tracks] = await Promise.all([getSite(), getAmbientTracks()]);
		audio.setTracks(tracks);
		renderHeader(document.getElementById('site-header'), site);
		renderFooter(document.getElementById('site-footer'), site);
		mountDock(document.getElementById('audio-dock'));
	} catch (err) {
		console.error('[boot]', err);
		main.innerHTML = errorView();
		return;
	}
	createRouter(onRoute).start();
}

boot();
