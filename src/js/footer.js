import { href } from './config.js';
import { logoMark, esc } from './components.js';

export function renderFooter(el, site) {
	const year = new Date().getFullYear();
	el.className =
		'relative overflow-hidden border-t border-charcoal bg-obsidian';
	el.innerHTML = `
    <div class="shell grid gap-14 py-20 sm:py-24 md:grid-cols-12">
      <div class="md:col-span-5">
        <a href="${href('')}" class="inline-flex items-center gap-3 text-soft" data-testid="footer-logo">
          ${logoMark('h-8 w-8')}<span class="font-serif text-2xl">${esc(site.name)}</span>
        </a>
        <p class="mt-6 max-w-xs font-serif text-xl italic leading-snug text-parchment">${esc(site.tagline)}</p>
      </div>
      <nav aria-label="Footer" class="md:col-span-3">
        <p class="eyebrow">Navigate</p>
        <ul class="mt-6 space-y-3 text-sm">
          <li><a class="link-u text-parchment" href="${href('')}" data-testid="footer-link-home">Home</a></li>
          <li><a class="link-u text-parchment" href="${href('writings/')}" data-testid="footer-link-writings">Writings</a></li>
          <li><a class="link-u text-parchment" href="${href('listen/')}" data-testid="footer-link-listen">Listen</a></li>
          <li><a class="link-u text-parchment" href="${href('about/')}" data-testid="footer-link-about">About</a></li>
        </ul>
      </nav>
      <div class="md:col-span-4">
        <p class="eyebrow">A note</p>
        <p class="mt-6 max-w-sm text-sm leading-relaxed text-ash">Best read slowly. Best heard with headphones, after dark. Sound only ever begins when you ask for it.</p>
      </div>
    </div>
    <p class="footer-mark pointer-events-none select-none whitespace-nowrap px-4 font-serif font-light leading-[0.8] text-charcoal" aria-hidden="true">The Quiet After</p>
    <div class="shell meta flex flex-col gap-2 border-t border-charcoal py-6 pb-28 sm:flex-row sm:justify-between sm:pb-6">
      <p data-testid="footer-copyright">© ${year} ${esc(site.author.pseudonym)}. Voices on this site are created with AI, the poems are created by ${esc(site.author.pseudonym)}</p>
      <p>Written in the quiet after.</p>
    </div>`;
}
