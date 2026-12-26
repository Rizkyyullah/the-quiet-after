import { getSite, getPoems } from '../data.js';
import { href } from '../config.js';
import {
	esc,
	icons,
	logoMark,
	maskLines,
	metaLine,
	poemHref,
	categoryHref,
	writingRowLink,
	hasNarration,
} from '../components.js';
import { mountAmbientControls } from '../ambient-controls.js';
import {
	revealLines,
	fadeUp,
	revealOnScroll,
	parallax,
	tilt,
	scrollIlluminate,
} from '../motion-fx.js';

const hero = site => `
  <section class="hero relative isolate min-h-[100svh] overflow-hidden" aria-labelledby="hero-title" data-testid="hero-section">
    <div class="hero-stage absolute inset-0 -z-10">
      <div class="hero-parallax absolute inset-0">
        <div class="hero-tilt absolute inset-[-5%]">
          <img src="${href('assets/images/hero.webp')}" width="2000" height="1335" fetchpriority="high" decoding="async"
            class="h-full w-full object-cover opacity-[0.55]" alt="Monochrome photograph of a dark sea dissolving into mist at the horizon." />
        </div>
      </div>
      <div class="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/45 to-abyss/75" aria-hidden="true"></div>
    </div>

    <div class="shell relative flex min-h-[100svh] flex-col justify-end pb-24 pt-32 sm:pb-24">
      <div class="mb-10 flex items-center gap-4" data-hero-fade>
        <span class="h-px w-10 bg-gold" aria-hidden="true"></span>
        <p class="eyebrow">A personal poetry archive · ${esc(site.author.pseudonym)}</p>
      </div>
      <h1 id="hero-title" class="hero-title font-serif font-light text-soft">
        ${maskLines(['The Quiet'])}
        <span class="mask-line" data-line><span class="italic text-parchment hero-indent">After</span></span>
      </h1>
      <div class="mt-12 grid gap-10 md:grid-cols-12 md:items-end">
        <p class="font-serif text-[1.65rem] italic leading-snug text-parchment sm:text-3xl md:col-span-6 lg:text-[2.35rem]">
          <span class="sr-only">${esc(site.tagline)}</span>
          <span aria-hidden="true">${maskLines(['Some things are better heard', 'in silence.'])}</span>
        </p>
        <div class="flex flex-col gap-8 md:col-span-5 md:col-start-8" data-hero-fade>
          <p class="max-w-sm text-[15px] leading-relaxed text-ash">${esc(site.heroIntro)}</p>
          <div class="flex flex-wrap gap-3">
            <a href="${href('writings/')}" class="btn btn-solid" data-testid="hero-explore-writings-btn">Explore Writings <span class="btn-icon">${icons.arrow}</span></a>
            <a href="${href('listen/')}" class="btn btn-ghost" data-testid="hero-listen-btn">Listen to My Voice</a>
          </div>
        </div>
      </div>
      <div class="scroll-cue absolute bottom-8 right-10 hidden items-center gap-4 lg:flex" aria-hidden="true">
        <span class="meta uppercase tracking-[0.3em]">Scroll</span><span class="scroll-cue-line"></span>
      </div>
    </div>
  </section>`;

const marquee = site => {
	const items = (site.marquee ?? [])
		.map(
			line =>
				`<span class="marquee-item font-serif text-2xl italic text-ash sm:text-4xl">${esc(line)}</span><span class="text-gold/70">${logoMark('h-5 w-5')}</span>`,
		)
		.join('');
	if (!items) return '';
	return `
  <section class="marquee border-y border-charcoal bg-obsidian py-7 sm:py-10" aria-label="Lines from the archive" data-testid="editorial-marquee">
    <div class="marquee-track"><div class="marquee-group">${items}</div><div class="marquee-group" aria-hidden="true">${items}</div></div>
  </section>`;
};

const featuredBlock = (poem, voiceCount) => `
  <section class="shell py-28 sm:py-40" aria-labelledby="featured-title">
    <div class="mb-14 flex items-end justify-between gap-6 border-b border-charcoal pb-6" data-reveal>
      <p class="eyebrow">Featured poem</p>
      <p class="meta">01 · ${esc(poem.category)}</p>
    </div>
    <div class="grid grid-cols-1 gap-6 md:grid-cols-12 lg:gap-8">
      <article class="group flex flex-col border border-charcoal bg-obsidian md:col-span-7 md:row-span-2" data-testid="featured-poem">
        <div data-clip>
          <a href="${poemHref(poem)}" class="block" tabindex="-1" aria-hidden="true">
            <figure class="clip-figure relative aspect-[4/3] overflow-hidden">
              <img src="${href(poem.cover.src)}" alt="${esc(poem.cover.alt)}" loading="lazy" decoding="async" width="1800" height="1200"
                class="h-full w-full scale-[1.04] object-cover opacity-80 transition-[opacity] duration-700 group-hover:opacity-100" />
            </figure>
          </a>
        </div>
        <div class="flex flex-1 flex-col gap-7 p-7 sm:p-10">
          <a href="${categoryHref(poem.category)}" class="eyebrow !text-gold self-start link-u">${esc(poem.category)}</a>
          <h2 id="featured-title" class="font-serif text-[2.6rem] font-light leading-[1] text-soft sm:text-6xl">
            <a href="${poemHref(poem)}" class="transition-colors duration-500 hover:text-gold" data-testid="featured-poem-title">${esc(poem.title)}</a>
          </h2>
          <blockquote class="font-serif text-xl italic leading-relaxed text-parchment sm:text-2xl">
            ${poem.stanzas[0].map(esc).join('<br />')}
          </blockquote>
          <div class="mt-auto flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-charcoal pt-6">
            <a href="${poemHref(poem)}" class="group/l inline-flex items-center gap-2 text-sm text-soft" data-testid="featured-read-link">
              <span class="link-u">Read the poem</span><span class="transition-transform duration-500 group-hover/l:translate-x-1">${icons.arrow}</span>
            </a>
            <a href="${poemHref(poem, 'listen')}" class="text-sm text-parchment link-u" data-testid="featured-listen-link">Listen</a>
            <span class="meta ml-auto flex gap-4">${metaLine(poem)}</span>
          </div>
        </div>
      </article>

      <div class="flex flex-col justify-between gap-12 border border-charcoal bg-ink p-7 sm:p-10 md:col-span-5" data-reveal data-testid="bento-voice-card">
        <div>
          <p class="eyebrow">The voice</p>
          <h3 class="mt-5 font-serif text-3xl font-light leading-tight text-soft sm:text-4xl">Heard in the voice<br />that wrote it.</h3>
          <p class="mt-5 max-w-sm text-sm leading-relaxed text-ash">${
						voiceCount
							? `${voiceCount} recording${voiceCount > 1 ? 's' : ''} in the author’s own voice.`
							: 'The author’s recordings are being prepared. Until they arrive, every poem waits to be read in your own voice.'
					}</p>
        </div>
        <a href="${href('listen/')}" class="group/l inline-flex items-center gap-2 self-start text-sm text-soft" data-testid="bento-listen-link">
          <span class="link-u">Enter the listening room</span><span class="transition-transform duration-500 group-hover/l:translate-x-1">${icons.arrow}</span>
        </a>
      </div>

      <div class="border border-charcoal bg-obsidian p-7 sm:p-10 md:col-span-5" data-reveal data-testid="bento-atmosphere-card">
        <p class="eyebrow">Atmosphere</p>
        <h3 class="mt-5 font-serif text-3xl font-light leading-tight text-soft">Four rooms of sound.</h3>
        <p class="mt-3 text-sm leading-relaxed text-ash">Composed live in your browser. Never autoplayed.</p>
        <div class="mt-8" data-ambient-slot></div>
      </div>
    </div>
  </section>`;

const latestBlock = poems => `
  <section class="border-t border-charcoal" aria-labelledby="latest-title">
    <div class="shell grid gap-14 py-28 sm:py-36 lg:grid-cols-12">
      <div class="lg:col-span-4" data-reveal>
        <p class="eyebrow">Latest writings</p>
        <h2 id="latest-title" class="mt-5 font-serif text-4xl font-light leading-tight text-soft sm:text-5xl">Recently<br /><em class="text-parchment">set down.</em></h2>
        <a href="${href('writings/')}" class="group/l mt-10 inline-flex items-center gap-2 text-sm text-soft" data-testid="latest-all-link">
          <span class="link-u">The full collection</span><span class="transition-transform duration-500 group-hover/l:translate-x-1">${icons.arrow}</span>
        </a>
      </div>
      <ol class="border-t border-charcoal lg:col-span-8" data-testid="latest-writings-list">
        ${poems.map(writingRowLink).join('')}
      </ol>
    </div>
  </section>`;

const statementBlock = site => `
  <section class="relative overflow-hidden border-t border-charcoal bg-obsidian" aria-labelledby="statement-label" data-testid="author-statement">
    <div class="shell grid gap-10 py-32 sm:py-44 lg:grid-cols-12">
      <p id="statement-label" class="eyebrow lg:col-span-3">Author’s statement</p>
      <figure class="lg:col-span-9">
        <blockquote class="statement font-serif font-light text-soft" data-statement>
          ${site.statement
						.split(' ')
						.map(w => `<span class="lit">${esc(w)}</span>`)
						.join(' ')}
        </blockquote>
        <figcaption class="mt-12 flex items-center gap-4">
          <span class="h-px w-10 bg-gold" aria-hidden="true"></span>
          <span class="meta uppercase tracking-[0.28em]">${esc(site.author.pseudonym)}</span>
        </figcaption>
      </figure>
    </div>
  </section>`;

export async function render(main) {
	const [site, poems] = await Promise.all([getSite(), getPoems()]);
	const featured = poems.find(p => p.featured) ?? poems[0];
	const voiceCount = poems.filter(hasNarration).length;

	main.innerHTML = `
    ${hero(site)}
    ${marquee(site)}
    ${featured ? featuredBlock(featured, voiceCount) : ''}
    ${poems.length ? latestBlock(poems.slice(0, 5)) : ''}
    ${statementBlock(site)}`;

	const heroEl = main.querySelector('.hero');
	revealLines(heroEl);
	fadeUp([...heroEl.querySelectorAll('[data-hero-fade]')], { delay: 0.7 });

	const cleanups = [
		parallax(heroEl.querySelector('.hero-parallax'), heroEl, { to: '22%' }),
		tilt(heroEl, heroEl.querySelector('.hero-tilt')),
		revealOnScroll(main),
		scrollIlluminate(main.querySelector('[data-statement]')),
	];
	const slot = main.querySelector('[data-ambient-slot]');
	if (slot)
		cleanups.push(
			mountAmbientControls(slot, {
				prefix: 'home',
				suggested: featured?.ambientTrack,
				cols: 2,
			}),
		);

	return () => cleanups.forEach(fn => fn?.());
}
