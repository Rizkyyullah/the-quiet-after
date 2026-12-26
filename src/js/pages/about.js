import { getSite } from '../data.js';
import { href } from '../config.js';
import { esc, icons, maskLines, pad2 } from '../components.js';
import { revealLines, revealOnScroll, parallax } from '../motion-fx.js';

export async function render(main) {
	const site = await getSite();
	const a = site.about;

	main.innerHTML = `
    <section class="shell pb-20 pt-36 sm:pt-48" aria-labelledby="about-title" data-testid="about-manifesto-section">
      <p class="eyebrow">About</p>
      <h1 id="about-title" class="page-title mt-6 font-serif font-light text-soft">
        ${maskLines([a.headline[0]])}
        <span class="mask-line" data-line><span class="italic text-parchment">${esc(a.headline[1])}</span></span>
      </h1>
      <p class="mt-12 max-w-2xl font-serif text-2xl italic leading-relaxed text-parchment sm:text-[1.75rem]">${esc(a.intro)}</p>
    </section>

    <div class="shell" data-clip>
      <figure class="clip-figure relative aspect-[4/5] overflow-hidden sm:aspect-[21/9]">
        <div class="about-parallax absolute inset-x-0 -top-[12%] h-[124%]">
          <img src="${href('assets/images/fog.webp')}" alt="Monochrome photograph of a still, fog-covered sea with no visible horizon." loading="lazy" decoding="async" width="1800" height="2700" class="h-full w-full object-cover object-[center_75%] opacity-60" />
        </div>
      </figure>
    </div>

    <section class="shell grid gap-12 py-28 sm:py-36 lg:grid-cols-12" aria-labelledby="philosophy-title">
      <h2 id="philosophy-title" class="eyebrow lg:col-span-3" data-reveal>The philosophy</h2>
      <div class="space-y-8 lg:col-span-7" data-reveal>
        ${a.philosophy.map(p => `<p class="font-serif text-2xl font-light leading-relaxed text-parchment sm:text-[1.75rem]">${esc(p)}</p>`).join('')}
      </div>
    </section>

    <section class="border-t border-charcoal" aria-labelledby="name-title">
      <div class="shell grid gap-12 py-28 sm:py-36 lg:grid-cols-12">
        <div class="lg:col-span-3" data-reveal>
          <h2 id="name-title" class="eyebrow">The name</h2>
        </div>
        <div class="lg:col-span-7" data-reveal>
          <p class="font-serif text-5xl font-light leading-[1] text-soft sm:text-6xl">The Quiet <em class="text-parchment">After</em></p>
          <div class="mt-10 space-y-6">${a.name.map(p => `<p class="text-base leading-relaxed text-ash sm:text-[17px]">${esc(p)}</p>`).join('')}</div>
        </div>
      </div>
    </section>

    <section class="border-t border-charcoal bg-obsidian" aria-labelledby="principles-title">
      <div class="shell py-28 sm:py-36">
        <h2 id="principles-title" class="eyebrow" data-reveal>Writing principles</h2>
        <ol class="mt-14 border-t border-charcoal" data-testid="about-principles">
          ${a.principles
						.map(
							(
								p,
								i,
							) => `<li class="grid gap-3 border-b border-charcoal py-9 sm:grid-cols-12 sm:items-baseline sm:gap-8" data-reveal>
                <span class="meta tabular-nums sm:col-span-1">${pad2(i + 1)}</span>
                <h3 class="font-serif text-3xl font-light text-soft sm:col-span-5">${esc(p.title)}</h3>
                <p class="text-[15px] leading-relaxed text-ash sm:col-span-6">${esc(p.text)}</p>
              </li>`,
						)
						.join('')}
        </ol>
      </div>
    </section>

    <section class="border-t border-charcoal" aria-labelledby="pen-title">
      <div class="shell grid gap-12 py-28 sm:py-36 lg:grid-cols-12">
        <h2 id="pen-title" class="eyebrow lg:col-span-3" data-reveal>The pen name</h2>
        <div class="lg:col-span-7" data-reveal data-testid="about-author-statement">
          <p class="font-serif text-5xl font-light text-soft sm:text-6xl">${esc(site.author.pseudonym)}</p>
          <p class="mt-8 text-base leading-relaxed text-ash sm:text-[17px]">${esc(a.pseudonymNote)}</p>
        </div>
      </div>
    </section>

    <section class="border-t border-charcoal bg-obsidian" aria-labelledby="manifesto-title">
      <div class="shell py-28 sm:py-40">
        <h2 id="manifesto-title" class="eyebrow" data-reveal>A short manifesto</h2>
        <ol class="mt-14 space-y-6 sm:space-y-8" data-testid="about-manifesto">
          ${a.manifesto
						.map(
							(line, i) =>
								`<li class="manifesto-line font-serif font-light leading-[1.08] text-soft" data-reveal><span class="meta mr-5 align-middle tabular-nums">${pad2(i + 1)}</span>${esc(line)}</li>`,
						)
						.join('')}
        </ol>
        <a href="${href('writings/')}" class="btn btn-solid mt-20" data-testid="about-read-btn">Begin reading <span class="btn-icon">${icons.arrow}</span></a>
      </div>
    </section>`;

	revealLines(main);
	const cleanups = [
		revealOnScroll(main),
		parallax(
			main.querySelector('.about-parallax'),
			main.querySelector('[data-clip]'),
			{ from: '-6%', to: '6%' },
		),
	];
	return () => cleanups.forEach(fn => fn?.());
}
