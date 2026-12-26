import { href } from './config.js';
import { logoMark, esc } from './components.js';
import { lockScroll, unlockScroll } from './smooth-scroll.js';

const LINKS = [
	{ key: 'home', label: 'Home', path: '' },
	{ key: 'writings', label: 'Writings', path: 'writings/' },
	{ key: 'listen', label: 'Listen', path: 'listen/' },
	{ key: 'about', label: 'About', path: 'about/' },
];

let header;
let toggle;
let menu;

export function renderHeader(el, site) {
	header = el;
	el.className = 'site-header fixed inset-x-0 top-0 z-50';
	el.innerHTML = `
    <div class="shell flex h-[72px] items-center justify-between gap-6">
      <a href="${href('')}" class="group relative z-10 flex items-center gap-3 text-soft" data-testid="nav-logo" aria-label="${esc(site.name)} — home">
        ${logoMark('h-7 w-7 transition-transform duration-700 ease-quiet group-hover:-translate-y-0.5')}
        <span class="font-serif text-[1.3rem] leading-none tracking-tight">${esc(site.name)}</span>
      </a>
      <nav aria-label="Primary" class="hidden md:block">
        <ul class="flex items-center gap-10">
          ${LINKS.map(l => `<li><a href="${href(l.path)}" class="nav-link" data-nav="${l.key}" data-testid="nav-link-${l.key}">${l.label}</a></li>`).join('')}
        </ul>
      </nav>
      <button type="button" class="menu-toggle relative z-10 grid h-11 w-11 place-items-center md:hidden" aria-expanded="false" aria-controls="mobile-menu" data-testid="nav-mobile-toggle">
        <span class="sr-only" data-el="label">Open menu</span>
        <span class="menu-icon" aria-hidden="true"><i></i><i></i></span>
      </button>
    </div>`;

	// Lives outside the header: a backdrop-filter on the header would trap a fixed overlay inside it.
	menu = document.createElement('div');
	menu.id = 'mobile-menu';
	menu.className = 'mobile-menu md:hidden';
	menu.hidden = true;
	menu.setAttribute('data-testid', 'mobile-menu');
	menu.setAttribute('data-lenis-prevent', '');
	menu.innerHTML = `
      <nav aria-label="Mobile" class="shell flex min-h-[100svh] flex-col justify-between pb-10 pt-28">
        <ul class="flex flex-col gap-2">
          ${LINKS.map(
						(
							l,
							i,
						) => `<li><a href="${href(l.path)}" class="mobile-link group flex items-baseline gap-5 py-2" data-nav="${l.key}" data-testid="mobile-nav-link-${l.key}">
              <span class="meta tabular-nums">0${i + 1}</span>
              <span class="font-serif text-5xl font-light text-soft">${l.label}</span>
            </a></li>`,
					).join('')}
        </ul>
        <p class="font-serif text-xl italic text-ash">${esc(site.tagline)}</p>
      </nav>`;
	el.after(menu);

	toggle = el.querySelector('.menu-toggle');
	toggle.addEventListener('click', () => setMenu(menu.hidden));
	document.addEventListener('keydown', e => {
		if (e.key === 'Escape' && !menu.hidden) {
			setMenu(false);
			toggle.focus();
		}
	});

	const onScroll = () =>
		el.classList.toggle('is-scrolled', window.scrollY > 24);
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();
}

function setMenu(open) {
	menu.hidden = !open;
	toggle.setAttribute('aria-expanded', String(open));
	toggle.querySelector('[data-el="label"]').textContent = open
		? 'Close menu'
		: 'Open menu';
	header.classList.toggle('menu-open', open);
	if (open) {
		lockScroll();
		menu.querySelector('a')?.focus();
	} else {
		unlockScroll();
	}
}

export function closeMenu() {
	if (menu && !menu.hidden) setMenu(false);
}

export function setActiveNav(routeName) {
	const key = routeName === 'poem' ? 'writings' : routeName;
	header?.querySelectorAll('[data-nav]').forEach(a => setCurrent(a, key));
	menu?.querySelectorAll('[data-nav]').forEach(a => setCurrent(a, key));
}

function setCurrent(a, key) {
	if (a.dataset.nav === key) a.setAttribute('aria-current', 'page');
	else a.removeAttribute('aria-current');
}
