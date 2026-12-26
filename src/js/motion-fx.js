// Motion helpers (motion's vanilla API). Every effect is additive: content is
// fully readable before JS runs, and nothing animates under reduced motion.
import { animate, inView, scroll, stagger } from 'motion';
import { prefersReducedMotion } from './config.js';

export const EASE = [0.16, 1, 0.3, 1];

export function revealLines(root, { delay = 0.15 } = {}) {
	if (prefersReducedMotion()) return;
	const inner = [...root.querySelectorAll('[data-line] > span')];
	if (!inner.length) return;
	inner.forEach(s => (s.style.transform = 'translateY(108%)'));
	animate(
		inner,
		{ transform: ['translateY(108%)', 'translateY(0%)'] },
		{ duration: 1.25, ease: EASE, delay: stagger(0.11, { startDelay: delay }) },
	);
}

export function fadeUp(els, { delay = 0 } = {}) {
	if (prefersReducedMotion() || !els.length) return;
	els.forEach(el => (el.style.opacity = '0'));
	animate(
		els,
		{ opacity: [0, 1], transform: ['translateY(18px)', 'translateY(0px)'] },
		{ duration: 1.1, ease: EASE, delay: stagger(0.1, { startDelay: delay }) },
	);
}

// Scroll reveals + clip-path image reveals. Returns a cleanup function.
export function revealOnScroll(root) {
	if (prefersReducedMotion()) return () => {};
	const stops = [];
	const items = [...root.querySelectorAll('[data-reveal]')];
	items.forEach(el => {
		el.style.opacity = '0';
		el.style.transform = 'translateY(28px)';
	});
	if (items.length) {
		stops.push(
			inView(
				items,
				el => {
					animate(
						el,
						{ opacity: 1, transform: 'translateY(0px)' },
						{ duration: 1.1, ease: EASE },
					);
				},
				{ amount: 0.1 },
			),
		);
	}
	// Observe the unclipped wrapper, animate the clipped child.
	const clips = [...root.querySelectorAll('[data-clip]')];
	clips.forEach(wrap => {
		const fig = wrap.querySelector('.clip-figure');
		if (fig) fig.style.clipPath = 'inset(14% 10% 14% 10%)';
	});
	if (clips.length) {
		stops.push(
			inView(
				clips,
				wrap => {
					const fig = wrap.querySelector('.clip-figure');
					const img = fig?.querySelector('img');
					if (fig)
						animate(
							fig,
							{ clipPath: 'inset(0% 0% 0% 0%)' },
							{ duration: 1.6, ease: EASE },
						);
					if (img)
						animate(
							img,
							{ transform: ['scale(1.18)', 'scale(1.04)'] },
							{ duration: 2.2, ease: EASE },
						);
				},
				{ amount: 0.1 },
			),
		);
	}
	return () => stops.forEach(stop => stop?.());
}

export function parallax(el, target, { from = '0%', to = '14%' } = {}) {
	if (prefersReducedMotion() || !el) return () => {};
	return scroll(
		animate(
			el,
			{ transform: [`translateY(${from})`, `translateY(${to})`] },
			{ ease: 'linear' },
		),
		{
			target,
			offset: ['start start', 'end start'],
		},
	);
}

// Subtle 3D tilt that follows the pointer (fine pointers only).
export function tilt(stage, layer, { max = 3 } = {}) {
	if (prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches)
		return () => {};
	const onMove = e => {
		const r = stage.getBoundingClientRect();
		const x = (e.clientX - r.left) / r.width - 0.5;
		const y = (e.clientY - r.top) / r.height - 0.5;
		animate(
			layer,
			{
				transform: `perspective(1400px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) scale(1.06)`,
			},
			{ duration: 1.4, ease: EASE },
		);
	};
	const onLeave = () =>
		animate(
			layer,
			{
				transform:
					'perspective(1400px) rotateX(0deg) rotateY(0deg) scale(1.06)',
			},
			{ duration: 1.6, ease: EASE },
		);
	stage.addEventListener('pointermove', onMove);
	stage.addEventListener('pointerleave', onLeave);
	return () => {
		stage.removeEventListener('pointermove', onMove);
		stage.removeEventListener('pointerleave', onLeave);
	};
}

// Words brighten one by one as the statement scrolls into the reading line.
export function scrollIlluminate(el) {
	if (prefersReducedMotion() || !el) return () => {};
	const words = [...el.querySelectorAll('.lit')];
	return scroll(
		progress => {
			const lit = progress * words.length * 1.15;
			words.forEach(
				(w, i) =>
					(w.style.opacity = String(Math.min(1, Math.max(0.3, lit - i + 0.3)))),
			);
		},
		{ target: el, offset: ['start 0.85', 'end 0.45'] },
	);
}

export async function pageOut(main) {
	if (prefersReducedMotion()) return;
	await animate(main, { opacity: 0 }, { duration: 0.28, ease: 'easeIn' })
		.finished;
}

export function pageIn(main) {
	if (prefersReducedMotion()) {
		main.style.opacity = '1';
		return;
	}
	animate(main, { opacity: [0, 1] }, { duration: 0.7, ease: EASE });
}
