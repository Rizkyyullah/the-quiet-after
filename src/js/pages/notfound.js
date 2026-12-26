import { href } from '../config.js';
import { maskLines } from '../components.js';
import { revealLines } from '../motion-fx.js';

export async function render(main) {
	main.innerHTML = `
    <section class="shell flex min-h-[90svh] flex-col justify-center py-40" data-testid="not-found">
      <p class="eyebrow">404</p>
      <h1 class="page-title mt-6 font-serif font-light text-soft">${maskLines(['This page', 'has gone quiet.'])}</h1>
      <a href="${href('')}" class="btn btn-ghost mt-14 self-start" data-testid="not-found-home-btn">Return home</a>
    </section>`;
	revealLines(main);
}
