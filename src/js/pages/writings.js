import { getPoems, getCategories, toSlug } from '../data.js';
import {
	esc,
	icons,
	maskLines,
	metaLine,
	poemHref,
	pad2,
	hasNarration,
} from '../components.js';
import { revealLines, revealOnScroll } from '../motion-fx.js';

const row = (poem, i) => `
  <li class="writing-row group relative border-b border-charcoal ${poem.featured ? 'is-featured' : ''}" data-testid="writing-item-card">
    <div class="grid grid-cols-[2.25rem_1fr] gap-4 py-10 sm:grid-cols-[4rem_1fr_auto] sm:items-end sm:py-12">
      <span class="meta pt-2 tabular-nums">${pad2(i + 1)}</span>
      <div class="min-w-0">
        ${poem.featured ? '<p class="eyebrow mb-4 !text-gold" data-testid="writing-featured-badge">Featured</p>' : ''}
        <h2 class="font-serif text-[2.1rem] font-light leading-[1.05] text-soft sm:text-5xl">
          <a href="${poemHref(poem)}" class="transition-colors duration-500 hover:text-gold" data-testid="writing-title-link">${esc(poem.title)}</a>
        </h2>
        <p class="mt-4 max-w-xl text-[15px] leading-relaxed text-ash">${esc(poem.description)}</p>
        <p class="meta mt-5 flex flex-wrap gap-x-5 gap-y-2">${metaLine(poem)}<span>${hasNarration(poem) ? 'Narrated' : 'Narration forthcoming'}</span></p>
      </div>
      <div class="col-start-2 flex gap-3 sm:col-start-auto">
        <a href="${poemHref(poem)}" class="btn btn-ghost !px-5 !py-2.5" data-testid="writing-read-btn">Read</a>
        <a href="${poemHref(poem, 'listen')}" class="btn btn-ghost !px-5 !py-2.5" data-testid="writing-listen-btn">Listen</a>
      </div>
    </div>
  </li>`;

export async function render(main, { params }) {
	const poems = await getPoems();
	let query = params.get('q') ?? '';
	const categories = await getCategories();
	let category =
		categories.find(c => toSlug(c) === params.get('category')) ?? 'All';

	main.innerHTML = `
    <section class="shell pb-16 pt-36 sm:pt-48" aria-labelledby="writings-title">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <div class="lg:col-span-8">
          <p class="eyebrow">The collection</p>
          <h1 id="writings-title" class="page-title mt-6 font-serif font-light text-soft">${maskLines(['Writings'])}</h1>
        </div>
        <p class="max-w-sm text-[15px] leading-relaxed text-ash lg:col-span-4">Every poem published in the archive — on existence, on what we feel, and on what we keep to ourselves.</p>
      </div>

      <div class="mt-20 flex flex-col gap-8 border-y border-charcoal py-6 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by category" class="-mx-1 flex flex-wrap gap-2">
          ${['All', ...categories]
						.map(
							c =>
								`<button type="button" class="chip" data-category="${esc(c)}" aria-pressed="false" data-testid="category-filter-${toSlug(c)}">${esc(c)}</button>`,
						)
						.join('')}
        </div>
        <div class="search relative lg:w-80">
          <label for="writings-search" class="sr-only">Search writings by title</label>
          <span class="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-ash">${icons.search}</span>
          <input id="writings-search" type="search" autocomplete="off" placeholder="Search by title" value="${esc(query)}"
            class="w-full border-0 border-b border-parchment/20 bg-transparent py-3 pl-8 pr-2 font-serif text-xl text-soft placeholder:text-ash focus:border-gold focus:outline-none focus:ring-0"
            data-testid="writings-search-input" />
        </div>
      </div>
      <p class="meta mt-6" role="status" data-el="count" data-testid="writings-result-count"></p>
      <ol class="mt-4 border-t border-charcoal" data-el="list" data-testid="writings-list"></ol>
      <div data-el="empty" hidden class="py-24" data-testid="writings-empty-state">
        <p class="font-serif text-3xl italic text-parchment">Nothing here answers to that name.</p>
        <button type="button" class="btn btn-ghost mt-8" data-act="reset" data-testid="writings-reset-btn">Clear search and filters</button>
      </div>
    </section>`;

	const list = main.querySelector('[data-el="list"]');
	const empty = main.querySelector('[data-el="empty"]');
	const count = main.querySelector('[data-el="count"]');
	const input = main.querySelector('#writings-search');

	function update() {
		const q = query.trim().toLowerCase();
		const results = poems.filter(
			p =>
				(category === 'All' || p.category === category) &&
				(!q || p.title.toLowerCase().includes(q)),
		);
		list.innerHTML = results.map(row).join('');
		empty.hidden = results.length > 0;
		count.textContent = `${results.length} ${results.length === 1 ? 'poem' : 'poems'}${category !== 'All' ? ` in ${category}` : ''}`;
		main
			.querySelectorAll('[data-category]')
			.forEach(b =>
				b.setAttribute('aria-pressed', String(b.dataset.category === category)),
			);
		const url = new URL(window.location.href);
		url.searchParams.delete('q');
		url.searchParams.delete('category');
		if (q) url.searchParams.set('q', query.trim());
		if (category !== 'All') url.searchParams.set('category', toSlug(category));
		history.replaceState(history.state, '', url.pathname + url.search);
	}

	const onClick = e => {
		const chip = e.target.closest('[data-category]');
		if (chip) {
			category = chip.dataset.category;
			update();
		}
		if (e.target.closest('[data-act="reset"]')) {
			query = '';
			category = 'All';
			input.value = '';
			update();
		}
	};
	const onInput = () => {
		query = input.value;
		update();
	};
	main.addEventListener('click', onClick);
	input.addEventListener('input', onInput);
	update();
	revealLines(main);
	const stopReveal = revealOnScroll(main);

	return () => {
		main.removeEventListener('click', onClick);
		input.removeEventListener('input', onInput);
		stopReveal();
	};
}
