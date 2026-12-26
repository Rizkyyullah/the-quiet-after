import Lenis from 'lenis';
import { prefersReducedMotion } from './config.js';

let lenis = null;

export function initSmoothScroll() {
	if (prefersReducedMotion()) return;
	lenis = new Lenis({
		duration: 1.2,
		easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
	});
	const raf = time => {
		lenis.raf(time);
		requestAnimationFrame(raf);
	};
	requestAnimationFrame(raf);
}

export function scrollToTop() {
	if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
	else window.scrollTo(0, 0);
}

export function scrollToElement(el, offset = -96) {
	if (!el) return;
	if (lenis) lenis.scrollTo(el, { offset });
	else
		window.scrollTo({
			top: el.getBoundingClientRect().top + window.scrollY + offset,
		});
}

export const lockScroll = () => {
	lenis?.stop();
	document.documentElement.style.overflow = 'hidden';
};

export const unlockScroll = () => {
	lenis?.start();
	document.documentElement.style.overflow = '';
};
