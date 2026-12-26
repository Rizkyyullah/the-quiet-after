// Small rendering helpers shared across pages.
import { href } from './config.js';
import { formatDate, toSlug } from './data.js';

export const esc = (s = '') =>
	String(s).replace(
		/[&<>"']/g,
		c =>
			({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
				c
			],
	);

const svg = (paths, cls = 'h-[18px] w-[18px]') =>
	`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const icons = {
	play: svg(
		'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
	),
	pause: svg('<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="2"/>'),
	volume: svg(
		'<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
	),
	mute: svg(
		'<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
	),
	arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
	arrowLeft: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
	arrowUpRight: svg('<path d="M7 17 17 7M8 7h9v9"/>'),
	search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
	chevron: svg('<path d="m6 15 6-6 6 6"/>'),
	close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
};

export const logoMark = (cls = 'h-7 w-7') =>
	`<svg class="${cls}" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6.5 19a9.5 9.5 0 0 1 19 0" stroke="currentColor" stroke-width="1.2"/><path d="M2.5 19h27" stroke="currentColor" stroke-width="1.2"/><path d="M9.5 23h13" stroke="currentColor" stroke-width="1.2" opacity=".55"/><path d="M13 27h6" stroke="currentColor" stroke-width="1.2" opacity=".3"/><circle cx="16" cy="12.6" r="1.5" fill="#A18C70"/></svg>`;

export const eq = (on = false) =>
	`<span class="eq${on ? ' is-on' : ''}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;

export const poemHref = (poem, mode) =>
	href(`writings/${poem.slug}/${mode === 'listen' ? '?mode=listen' : ''}`);

export const categoryHref = category =>
	href(`writings/?category=${toSlug(category)}`);

export const hasNarration = poem => Boolean(poem?.narration?.src);

export const pad2 = n => String(n).padStart(2, '0');

// Masked line markup for kinetic reveals; text stays readable if JS animation never runs.
export const maskLines = (lines, cls = '') =>
	lines
		.map(
			l =>
				`<span class="mask-line" data-line><span class="${cls}">${esc(l)}</span></span>`,
		)
		.join('');

export function splitTitle(title) {
	const words = title.split(' ');
	if (words.length < 3) return [title];
	const mid = Math.ceil(words.length / 2);
	return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

export function metaLine(poem) {
	return `<span>${esc(poem.category)}</span><time datetime="${esc(poem.publishedAt)}">${esc(formatDate(poem.publishedAt))}</time><span>${esc(poem.readingTime)}</span>`;
}

// Whole-row link used on the homepage list.
export function writingRowLink(poem, index) {
	return `
  <li class="writing-row border-b border-charcoal" data-reveal data-testid="latest-writing-item">
    <a href="${poemHref(poem)}" class="group grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-4 py-9 sm:grid-cols-[4rem_1fr_auto] sm:py-11" data-testid="latest-writing-link-${esc(poem.slug)}">
      <span class="meta tabular-nums">${pad2(index + 1)}</span>
      <span class="min-w-0">
        <span class="block font-serif text-3xl font-light leading-tight text-soft transition-colors duration-500 group-hover:text-gold sm:text-[2.6rem]">${esc(poem.title)}</span>
        <span class="mt-3 block max-w-xl text-sm leading-relaxed text-ash">${esc(poem.description)}</span>
        <span class="meta mt-5 flex flex-wrap gap-x-5 gap-y-2">${metaLine(poem)}</span>
      </span>
      <span class="row-arrow text-ash transition-[color,transform] duration-500 ease-quiet group-hover:translate-x-1 group-hover:text-soft">${icons.arrow}</span>
    </a>
  </li>`;
}
