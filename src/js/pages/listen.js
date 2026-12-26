import { getPoems } from '../data.js';
import { audio } from '../audio-manager.js';
import {
	esc,
	icons,
	eq,
	maskLines,
	poemHref,
	hasNarration,
} from '../components.js';
import { formatTime } from '../data.js';
import { mountAmbientControls } from '../ambient-controls.js';
import { revealLines, revealOnScroll } from '../motion-fx.js';

const trackRow = poem => `
  <li class="listen-row grid grid-cols-[auto_1fr_auto] items-center gap-5 border-b border-charcoal py-7 sm:gap-8" data-slug="${esc(poem.slug)}" data-testid="listen-track-row">
    <button type="button" class="play-btn play-btn--lg" data-play="${esc(poem.slug)}" data-testid="listen-track-play-btn-${esc(poem.slug)}" aria-label="Play narration of ${esc(poem.title)}">${icons.play}</button>
    <div class="min-w-0">
      <a href="${poemHref(poem, 'listen')}" class="font-serif text-2xl font-light text-soft transition-colors duration-500 hover:text-gold sm:text-3xl" data-testid="listen-track-link">${esc(poem.title)}</a>
      <p class="meta mt-2">${esc(poem.category)} <span data-el="state" class="ml-3 text-gold"></span></p>
    </div>
    <div class="flex items-center gap-4">
      <span data-el="eq" class="text-gold"></span>
      <span class="meta tabular-nums" data-el="duration" data-testid="listen-track-duration">${poem.narration.duration ? formatTime(poem.narration.duration) : '--:--'}</span>
    </div>
  </li>`;

const awaitingRow = poem => `
  <li class="border-b border-charcoal" data-testid="listen-awaiting-row">
    <a href="${poemHref(poem)}" class="group flex items-baseline justify-between gap-6 py-6">
      <span class="font-serif text-2xl font-light text-parchment transition-colors duration-500 group-hover:text-soft">${esc(poem.title)}</span>
      <span class="meta shrink-0">Read now</span>
    </a>
  </li>`;

export async function render(main) {
	const poems = await getPoems();
	const narrated = poems.filter(hasNarration);
	const awaiting = poems.filter(p => !hasNarration(p));

	main.innerHTML = `
    <section class="shell pb-20 pt-36 sm:pt-48" aria-labelledby="listen-title" data-testid="listen-archive-container">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <div class="lg:col-span-8">
          <p class="eyebrow">The listening room</p>
          <h1 id="listen-title" class="page-title mt-6 font-serif font-light text-soft">${maskLines(['Listen'])}</h1>
        </div>
        <p class="max-w-sm text-[15px] leading-relaxed text-ash lg:col-span-4">Poems to be heard — calm, slow, close.</p>
      </div>

      <div class="mt-20 grid gap-16 lg:grid-cols-12">
        <div class="lg:col-span-7">
          <p class="eyebrow mb-6">Recordings</p>
          ${
						narrated.length
							? `<ol class="border-t border-charcoal" data-el="tracks">${narrated.map(trackRow).join('')}</ol>`
							: `<div class="border border-charcoal bg-obsidian p-8 sm:p-12" data-testid="listen-empty-state">
                  <p class="font-serif text-3xl font-light leading-tight text-soft sm:text-4xl">The voice has not<br /><em class="text-parchment">arrived yet.</em></p>
                  <p class="mt-6 max-w-md text-sm leading-relaxed text-ash">Recordings are added one at a time. When one is ready it will appear here.</p>
                </div>`
					}
          ${
						awaiting.length
							? `<div class="mt-16" data-reveal>
                  <p class="eyebrow mb-4">Awaiting the voice</p>
                  <ol class="border-t border-charcoal">${awaiting.map(awaitingRow).join('')}</ol>
                </div>`
							: ''
					}
        </div>
        <section class="lg:col-span-4 lg:col-start-9" aria-labelledby="soundscapes-title" data-reveal>
          <div class="border border-charcoal bg-obsidian p-6 sm:p-8 lg:sticky lg:top-28">
            <p class="eyebrow">Soundscapes</p>
            <h2 id="soundscapes-title" class="mt-4 font-serif text-3xl font-light text-soft">Something to read beside.</h2>
            <p class="mt-3 text-sm leading-relaxed text-ash">Composed live in your browser from noise and tone. They keep playing as you move through the archive.</p>
            <div class="mt-8" data-ambient-slot></div>
          </div>
        </section>
      </div>
    </section>`;

	const cleanups = [
		mountAmbientControls(main.querySelector('[data-ambient-slot]'), {
			prefix: 'listen',
			cols: 1,
			showDuck: true,
		}),
		revealOnScroll(main),
	];
	revealLines(main);

	const list = main.querySelector('[data-el="tracks"]');
	if (list) {
		const onClick = e => {
			const btn = e.target.closest('[data-play]');
			if (btn)
				audio.toggleNarration(narrated.find(p => p.slug === btn.dataset.play));
		};
		list.addEventListener('click', onClick);
		cleanups.push(() => list.removeEventListener('click', onClick));
		cleanups.push(
			audio.subscribe(s => {
				const n = s.narration;
				list.querySelectorAll('[data-slug]').forEach(rowEl => {
					const poem = narrated.find(p => p.slug === rowEl.dataset.slug);
					const mine = n.slug === poem.slug;
					const active = mine && ['playing', 'loading'].includes(n.status);
					const btn = rowEl.querySelector('[data-play]');
					btn.innerHTML = active ? icons.pause : icons.play;
					btn.setAttribute(
						'aria-label',
						`${active ? 'Pause' : 'Play'} narration of ${poem.title}`,
					);
					btn.setAttribute('aria-pressed', String(active));
					rowEl.classList.toggle('is-playing', active);
					rowEl.querySelector('[data-el="eq"]').innerHTML = eq(
						mine && n.status === 'playing',
					);
					rowEl.querySelector('[data-el="state"]').textContent = !mine
						? ''
						: n.status === 'playing'
							? 'Now playing'
							: n.status === 'loading'
								? 'Loading…'
								: n.error || (n.status === 'paused' ? 'Paused' : '');
					if (mine && n.duration)
						rowEl.querySelector('[data-el="duration"]').textContent =
							active || n.currentTime
								? `${formatTime(n.currentTime)} / ${formatTime(n.duration)}`
								: formatTime(n.duration);
				});
			}),
		);
	}

	return () => cleanups.forEach(fn => fn?.());
}
