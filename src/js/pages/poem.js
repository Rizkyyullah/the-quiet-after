import { getSite, getPoems, getAmbientTracks, formatDate } from '../data.js';
import { href } from '../config.js';
import {
	esc,
	icons,
	maskLines,
	splitTitle,
	poemHref,
	categoryHref,
	writingRowLink,
	hasNarration,
} from '../components.js';
import { mountNarrationPlayer } from '../narration-player.js';
import { mountAmbientControls } from '../ambient-controls.js';
import { createSync } from '../narration-sync.js';
import { revealLines, revealOnScroll, parallax } from '../motion-fx.js';
import * as notfound from './notfound.js';

const ROMAN = [
	'I',
	'II',
	'III',
	'IV',
	'V',
	'VI',
	'VII',
	'VIII',
	'IX',
	'X',
	'XI',
	'XII',
	'XIII',
	'XIV',
	'XV',
	'XVI',
	'XVII',
	'XVIII',
	'XIX',
	'XX',
];

function poemText(poem) {
	let w = 0;
	return poem.stanzas
		.map(
			(stanza, si) =>
				`<p class="stanza" data-num="${ROMAN[si] ?? si + 1}">${stanza
					.map(
						line =>
							`<span class="line" data-testid="poem-stanza-line">${line
								.split(/\s+/)
								.filter(Boolean)
								.map(t => `<span class="w" data-w="${w++}">${esc(t)}</span>`)
								.join(' ')}</span>`,
					)
					.join('')}</p>`,
		)
		.join('');
}

const neighbour = (poem, dir) => {
	const label = dir === 'prev' ? 'Previous poem' : 'Next poem';
	const align = dir === 'prev' ? '' : 'sm:items-end sm:text-right';
	if (!poem) {
		return `<div class="flex flex-col gap-3 py-12 ${align}" data-testid="poem-${dir}-empty">
      <span class="eyebrow">${label}</span>
      <span class="font-serif text-2xl italic text-ash">${dir === 'prev' ? 'This is where the archive begins.' : 'The next poem has not been written yet.'}</span>
    </div>`;
	}
	return `<a href="${poemHref(poem)}" class="group flex flex-col gap-3 py-12 ${align}" data-testid="poem-${dir}-btn">
    <span class="eyebrow inline-flex items-center gap-2">${dir === 'prev' ? icons.arrowLeft : ''}${label}${dir === 'next' ? icons.arrow : ''}</span>
    <span class="font-serif text-3xl font-light text-soft transition-colors duration-500 group-hover:text-gold">${esc(poem.title)}</span>
  </a>`;
};

export async function render(main, { route, params }) {
	const [site, poems, tracks] = await Promise.all([
		getSite(),
		getPoems(),
		getAmbientTracks(),
	]);
	const index = poems.findIndex(p => p.slug === route.slug);
	if (index < 0) return notfound.render(main);

	const poem = poems[index];
	const older = poems[index + 1];
	const newer = poems[index - 1];
	const related = poems
		.filter(p => p.slug !== poem.slug && p.category === poem.category)
		.slice(0, 3);
	const suggested = tracks.find(t => t.id === poem.ambientTrack);
	const narrated = hasNarration(poem);
	let mode = params.get('mode') === 'listen' ? 'listen' : 'read';

	main.innerHTML = `
    <article aria-labelledby="poem-title" data-testid="poem-reader-container">
      <header class="shell pb-14 pt-36 sm:pt-44">
        <nav aria-label="Breadcrumb" class="meta mb-14 flex items-center gap-3">
          <a href="${href('writings/')}" class="link-u" data-testid="breadcrumb-writings">Writings</a><span aria-hidden="true">/</span>
          <a href="${categoryHref(poem.category)}" class="link-u" data-testid="breadcrumb-category">${esc(poem.category)}</a>
        </nav>
        <div class="grid gap-12 lg:grid-cols-12 lg:items-end">
          <h1 id="poem-title" class="poem-title font-serif font-light text-soft lg:col-span-9" data-testid="poem-title">${maskLines(splitTitle(poem.title))}</h1>
          <dl class="meta grid grid-cols-2 gap-x-6 gap-y-5 border-t border-charcoal pt-6 lg:col-span-3" data-testid="poem-meta">
            <div><dt class="mb-1 text-[10px] uppercase tracking-[0.24em]">Category</dt><dd class="text-parchment">${esc(poem.category)}</dd></div>
            <div><dt class="mb-1 text-[10px] uppercase tracking-[0.24em]">Published</dt><dd class="text-parchment"><time datetime="${esc(poem.publishedAt)}">${esc(formatDate(poem.publishedAt))}</time></dd></div>
            <div><dt class="mb-1 text-[10px] uppercase tracking-[0.24em]">Reading</dt><dd class="text-parchment">${esc(poem.readingTime)}</dd></div>
            <div><dt class="mb-1 text-[10px] uppercase tracking-[0.24em]">Voice</dt><dd class="text-parchment">${narrated ? 'Narrated' : 'Forthcoming'}</dd></div>
          </dl>
        </div>
        <p class="mt-12 max-w-2xl font-serif text-xl italic leading-relaxed text-parchment sm:text-2xl">${esc(poem.description)}</p>
      </header>

      <div class="shell" data-clip>
        <figure class="clip-figure relative aspect-[4/5] overflow-hidden sm:aspect-[16/9] lg:aspect-[21/9]">
          <div class="cover-parallax absolute inset-x-0 -top-[12%] h-[124%]">
            <img src="${href(poem.cover.src)}" alt="${esc(poem.cover.alt)}" decoding="async" width="1800" height="1200" class="h-full w-full object-cover opacity-80" />
          </div>
          ${poem.cover.credit ? `<figcaption class="meta absolute bottom-4 left-4 bg-abyss/70 px-2 py-1">${esc(poem.cover.credit)}</figcaption>` : ''}
        </figure>
      </div>

      <div class="shell mt-16 sm:mt-24">
        <div role="tablist" aria-label="How would you like to experience this poem?" class="mode-tabs relative inline-flex rounded-full border border-charcoal p-1" data-testid="poem-mode-tabs">
          <span class="mode-pill" aria-hidden="true"></span>
          <button type="button" role="tab" id="tab-read" aria-controls="poem-panel" data-mode="read" class="mode-tab" data-testid="mode-toggle-reading">Reading</button>
          <button type="button" role="tab" id="tab-listen" aria-controls="poem-panel" data-mode="listen" class="mode-tab" data-testid="mode-toggle-listening">Listening</button>
        </div>
      </div>

      <div id="poem-panel" role="tabpanel" class="shell mt-14 grid gap-14 pb-28 sm:pb-36 lg:grid-cols-12 lg:gap-10" data-testid="poem-panel">
        <div class="poem-col lg:col-span-7">
          <div class="poem" lang="en" data-testid="poem-text">${poemText(poem)}</div>
          <p class="mt-20 flex items-center gap-4"><span class="h-px w-10 bg-gold" aria-hidden="true"></span><span class="meta uppercase tracking-[0.28em]">${esc(site.author.pseudonym)}</span></p>
        </div>
        <aside class="poem-aside lg:col-span-4 lg:col-start-9" aria-label="Sound for this poem">
          <div class="flex flex-col gap-6 lg:sticky lg:top-28">
            <div data-narration-slot></div>
            <section class="border border-charcoal bg-obsidian p-6 sm:p-8" aria-label="Ambient music" data-testid="poem-ambient-panel">
              <div class="mb-6 flex items-center justify-between gap-4">
                <p class="eyebrow">Atmosphere</p>
                ${suggested ? `<span class="meta">Suggested: ${esc(suggested.title)}</span>` : ''}
              </div>
              <div data-ambient-slot></div>
            </section>
          </div>
        </aside>
      </div>

      <nav aria-label="More poems" class="border-t border-charcoal">
        <div class="shell grid divide-y divide-charcoal sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div class="sm:pr-10">${neighbour(older, 'prev')}</div>
          <div class="sm:pl-10">${neighbour(newer, 'next')}</div>
        </div>
      </nav>

      <section class="border-t border-charcoal" aria-labelledby="related-title" data-testid="related-writings">
        <div class="shell grid gap-12 py-24 sm:py-32 lg:grid-cols-12">
          <div class="lg:col-span-4">
            <p class="eyebrow">Related writings</p>
            <h2 id="related-title" class="mt-5 font-serif text-4xl font-light text-soft">More from <em class="text-parchment">${esc(poem.category)}</em></h2>
          </div>
          <div class="lg:col-span-8">
            ${
							related.length
								? `<ol class="border-t border-charcoal">${related.map(writingRowLink).join('')}</ol>`
								: `<p class="font-serif text-2xl italic leading-snug text-parchment" data-testid="related-empty">No other poem shares this room yet.</p>
                   <a href="${href('writings/')}" class="group/l mt-8 inline-flex items-center gap-2 text-sm text-soft" data-testid="related-browse-link"><span class="link-u">Browse all writings</span>${icons.arrow}</a>`
						}
          </div>
        </div>
      </section>
    </article>`;

	const poemEl = main.querySelector('.poem');
	const aside = main.querySelector('.poem-aside');
	const narrationSlot = main.querySelector('[data-narration-slot]');
	const sync = createSync(poemEl, poem);
	const cleanups = [
		mountAmbientControls(main.querySelector('[data-ambient-slot]'), {
			prefix: 'poem',
			suggested: poem.ambientTrack,
			cols: 1,
			showDuck: narrated,
		}),
		mountNarrationPlayer(narrationSlot, poem, {
			hasSync: sync.available,
			onFollowChange: v => sync.setFollow(v),
		}),
		() => sync.destroy(),
		revealOnScroll(main),
		parallax(
			main.querySelector('.cover-parallax'),
			main.querySelector('[data-clip]'),
			{ from: '-6%', to: '6%' },
		),
	];

	const tabs = [...main.querySelectorAll('[role="tab"]')];
	function setMode(next, { focus = false } = {}) {
		mode = next;
		tabs.forEach(t => {
			const on = t.dataset.mode === mode;
			t.setAttribute('aria-selected', String(on));
			t.tabIndex = on ? 0 : -1;
			if (on && focus) t.focus();
		});
		main
			.querySelector('#poem-panel')
			.setAttribute('aria-labelledby', `tab-${mode}`);
		main.querySelector('.mode-tabs').dataset.active = mode;
		narrationSlot.hidden = mode !== 'listen';
		aside.classList.toggle('order-first', mode === 'listen');
		aside.classList.toggle('lg:order-none', mode === 'listen');
		poemEl.classList.toggle('is-listening', mode === 'listen');
		const url = new URL(window.location.href);
		if (mode === 'listen') url.searchParams.set('mode', 'listen');
		else url.searchParams.delete('mode');
		history.replaceState(history.state, '', url.pathname + url.search);
	}
	const onTabClick = e => {
		const tab = e.target.closest('[role="tab"]');
		if (tab) setMode(tab.dataset.mode);
	};
	const onTabKey = e => {
		if (
			!['ArrowLeft', 'ArrowRight'].includes(e.key) ||
			!e.target.closest('[role="tab"]')
		)
			return;
		e.preventDefault();
		setMode(mode === 'read' ? 'listen' : 'read', { focus: true });
	};
	const tablist = main.querySelector('.mode-tabs');
	tablist.addEventListener('click', onTabClick);
	tablist.addEventListener('keydown', onTabKey);
	setMode(mode);
	revealLines(main.querySelector('header'));

	return () => {
		tablist.removeEventListener('click', onTabClick);
		tablist.removeEventListener('keydown', onTabKey);
		cleanups.forEach(fn => fn?.());
	};
}
