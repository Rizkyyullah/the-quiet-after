// Persistent dock: lives outside <main>, so ambient music and narration survive page changes.
import { audio } from './audio-manager.js';
import { mountAmbientControls } from './ambient-controls.js';
import { esc, icons, eq } from './components.js';
import { href } from './config.js';
import { formatTime } from './data.js';

export function mountDock(el) {
	el.className =
		'dock fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]';
	el.setAttribute('data-testid', 'ambient-player-container');
	el.innerHTML = `
    <div id="dock-panel" class="dock-panel mb-2 max-h-[72vh] overflow-y-auto rounded-2xl border border-parchment/10 bg-abyss/90 p-5 backdrop-blur-xl sm:p-6" data-lenis-prevent hidden data-testid="ambient-dock-panel">
      <div data-el="narration" class="mb-6 border-b border-charcoal pb-6" hidden></div>
      <p class="eyebrow mb-5">Atmosphere</p>
      <div data-el="controls"></div>
    </div>
    <div class="dock-bar flex items-center gap-3 rounded-full border border-parchment/10 bg-abyss/85 py-2 pl-2 pr-2 backdrop-blur-xl">
      <button type="button" class="play-btn play-btn--sm" data-act="toggle" data-testid="ambient-play-pause-btn"></button>
      <button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left" data-act="expand" aria-expanded="false" aria-controls="dock-panel" data-testid="ambient-dock-expand-btn">
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[10px] font-medium uppercase tracking-[0.24em] text-ash" data-el="label">Atmosphere</span>
          <span class="block truncate font-serif text-[1.05rem] leading-tight text-soft" data-el="name"></span>
        </span>
        <span data-el="eq" class="text-gold"></span>
        <span class="dock-chevron grid h-8 w-8 place-items-center rounded-full text-ash transition-transform duration-500 ease-quiet">${icons.chevron}</span>
        <span class="sr-only">Show sound settings</span>
      </button>
    </div>`;

	const panel = el.querySelector('#dock-panel');
	const expand = el.querySelector('[data-act="expand"]');
	const toggle = el.querySelector('[data-act="toggle"]');
	const narrationEl = el.querySelector('[data-el="narration"]');
	const bar = el.querySelector('.dock-bar');
	const barEl = name => bar.querySelector(`[data-el="${name}"]`);
	mountAmbientControls(el.querySelector('[data-el="controls"]'), {
		prefix: 'dock',
		cols: 2,
		showDuck: true,
	});

	const setOpen = open => {
		panel.hidden = !open;
		expand.setAttribute('aria-expanded', String(open));
		el.classList.toggle('is-open', open);
	};

	el.addEventListener('click', e => {
		const act = e.target.closest('[data-act]')?.dataset.act;
		if (act === 'expand') setOpen(panel.hidden);
		if (act === 'toggle') audio.toggleAmbient();
		if (act === 'narration-toggle') {
			const n = audio.state.narration;
			if (n.status === 'playing' || n.status === 'loading')
				audio.pauseNarration();
			else audio.resumeNarration();
		}
		if (e.target.closest('a')) setOpen(false);
	});
	document.addEventListener('keydown', e => {
		if (e.key === 'Escape' && !panel.hidden) {
			setOpen(false);
			expand.focus();
		}
	});
	document.addEventListener('pointerdown', e => {
		if (!panel.hidden && !el.contains(e.target)) setOpen(false);
	});

	audio.subscribe(s => {
		const a = s.ambient;
		const n = s.narration;
		const active = ['playing', 'starting'].includes(a.status);
		const track = s.tracks.find(t => t.id === a.trackId);
		barEl('name').textContent = track?.title ?? 'Silence';
		barEl('eq').innerHTML = eq(a.status === 'playing' && !a.muted);
		toggle.innerHTML = active ? icons.pause : icons.play;
		toggle.setAttribute(
			'aria-label',
			`${active ? 'Pause' : 'Play'} ambient soundscape${track ? `: ${track.title}` : ''}`,
		);
		toggle.setAttribute('aria-pressed', String(active));

		const speaking = n.status === 'playing' || n.status === 'loading';
		barEl('label').textContent = speaking ? `Voice · ${n.title}` : 'Atmosphere';
		narrationEl.hidden = !n.slug;
		if (n.slug) {
			const frac = n.duration ? (n.currentTime / n.duration) * 100 : 0;
			narrationEl.innerHTML = `
        <p class="eyebrow mb-4">Now narrating</p>
        <div class="flex items-center gap-4">
          <button type="button" class="play-btn play-btn--sm" data-act="narration-toggle" data-testid="dock-narration-toggle-btn" aria-label="${speaking ? 'Pause' : 'Play'} narration">${speaking ? icons.pause : icons.play}</button>
          <a href="${href(`writings/${esc(n.slug)}/?mode=listen`)}" class="min-w-0 flex-1 truncate font-serif text-lg text-soft link-u" data-testid="dock-narration-link">${esc(n.title)}</a>
          <span class="meta tabular-nums">${formatTime(n.currentTime)}</span>
        </div>
        <div class="mt-4 h-px w-full bg-parchment/15"><div class="h-px bg-gold" style="width:${frac}%"></div></div>`;
		}
	});
}
