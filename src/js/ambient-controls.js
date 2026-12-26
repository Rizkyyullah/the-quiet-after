// Ambient music controls (play/pause, track choice, volume). Used inline on pages and inside the dock.
import { audio } from './audio-manager.js';
import { esc, icons, eq } from './components.js';

const STATUS = {
	idle: 'Silent until you press play',
	paused: 'Paused',
	starting: 'Rising…',
	playing: 'Playing · generated in your browser',
};

export function mountAmbientControls(
	el,
	{ prefix, suggested = null, cols = 2, showDuck = false },
) {
	const tracks = audio.state.tracks;
	let chosen = tracks.some(t => t.id === suggested)
		? suggested
		: audio.state.ambient.trackId;

	if (!tracks.length) {
		el.innerHTML = `<p class="text-sm text-ash">No soundscapes are configured.</p>`;
		return () => {};
	}

	el.innerHTML = `
    <div data-testid="${prefix}-ambient-controls">
      <div class="flex items-center gap-4">
        <button type="button" class="play-btn" data-act="toggle" data-testid="${prefix}-ambient-play-btn"></button>
        <div class="min-w-0 flex-1">
          <p class="truncate font-serif text-xl leading-tight text-soft" data-el="name"></p>
          <p class="meta mt-1" data-el="status" role="status"></p>
        </div>
        <span data-el="eq" class="text-gold"></span>
      </div>
      <div role="radiogroup" aria-label="Choose a soundscape" class="mt-6 grid ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-px border border-charcoal bg-charcoal">
        ${tracks
					.map(
						t => `<button type="button" role="radio" aria-checked="false" data-track="${esc(t.id)}" data-testid="${prefix}-ambient-track-${esc(t.id)}" class="track-opt bg-obsidian px-4 py-3 text-left">
              <span class="block font-serif text-[1.15rem] leading-snug text-parchment">${esc(t.title)}</span>
              <span class="mt-0.5 block text-[12px] leading-snug text-ash">${esc(t.mood)}</span>
            </button>`,
					)
					.join('')}
      </div>
      <div class="mt-5 flex items-center gap-3">
        <button type="button" class="icon-btn" data-act="mute" data-testid="${prefix}-ambient-mute-btn"></button>
        <label class="sr-only" for="${prefix}-ambient-volume">Ambient music volume</label>
        <input id="${prefix}-ambient-volume" type="range" min="0" max="100" step="1" class="range" data-el="volume" data-testid="${prefix}-ambient-volume-slider" />
        <span class="meta w-8 text-right tabular-nums" data-el="volume-value" aria-hidden="true"></span>
      </div>
      ${
				showDuck
					? `<label class="mt-4 flex cursor-pointer items-center gap-3 text-[13px] text-ash">
              <input type="checkbox" class="check" data-el="duck" data-testid="${prefix}-ambient-duck-toggle" />
              Soften the music while the voice speaks
            </label>`
					: ''
			}
    </div>`;

	const q = name => el.querySelector(`[data-el="${name}"]`);
	const toggleBtn = el.querySelector('[data-act="toggle"]');
	const muteBtn = el.querySelector('[data-act="mute"]');
	const volume = q('volume');

	const onClick = e => {
		const trackBtn = e.target.closest('[data-track]');
		if (trackBtn) {
			chosen = trackBtn.dataset.track;
			audio.selectAmbient(chosen);
			render(audio.state);
			return;
		}
		const act = e.target.closest('[data-act]')?.dataset.act;
		if (act === 'toggle') {
			const active = ['playing', 'starting'].includes(
				audio.state.ambient.status,
			);
			audio.toggleAmbient(active ? audio.state.ambient.trackId : chosen);
		}
		if (act === 'mute') audio.toggleAmbientMute();
	};
	const onInput = e => {
		if (e.target === volume) audio.setAmbientVolume(volume.value / 100);
		if (e.target.dataset.el === 'duck') audio.setDuck(e.target.checked);
	};
	// Arrow keys move between soundscapes, as expected for a radio group.
	const onKey = e => {
		const btn = e.target.closest('[data-track]');
		if (
			!btn ||
			!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)
		)
			return;
		e.preventDefault();
		const all = [...el.querySelectorAll('[data-track]')];
		const step = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1;
		all[(all.indexOf(btn) + step + all.length) % all.length].focus();
	};

	function render(s) {
		const a = s.ambient;
		const active = ['playing', 'starting'].includes(a.status);
		if (active) chosen = a.trackId;
		const shown = tracks.find(t => t.id === chosen) ?? tracks[0];
		q('name').textContent = shown.title;
		q('status').textContent =
			a.status === 'error'
				? a.error
				: a.muted && active
					? 'Muted'
					: STATUS[a.status];
		q('eq').innerHTML = eq(a.status === 'playing' && !a.muted);
		toggleBtn.innerHTML = active ? icons.pause : icons.play;
		toggleBtn.setAttribute(
			'aria-label',
			`${active ? 'Pause' : 'Play'} ambient soundscape: ${shown.title}`,
		);
		toggleBtn.setAttribute('aria-pressed', String(active));
		el.querySelectorAll('[data-track]').forEach(b => {
			const on = b.dataset.track === shown.id;
			b.setAttribute('aria-checked', String(on));
			b.tabIndex = on ? 0 : -1;
		});
		const level = a.muted ? 0 : Math.round(a.volume * 100);
		if (document.activeElement !== volume) volume.value = String(level);
		volume.style.setProperty('--fill', `${level}%`);
		volume.setAttribute('aria-valuetext', `${level} percent`);
		q('volume-value').textContent = String(level);
		muteBtn.innerHTML = a.muted ? icons.mute : icons.volume;
		muteBtn.setAttribute(
			'aria-label',
			a.muted ? 'Unmute ambient music' : 'Mute ambient music',
		);
		muteBtn.setAttribute('aria-pressed', String(a.muted));
		const duck = q('duck');
		if (duck) duck.checked = a.duck;
	}

	el.addEventListener('click', onClick);
	el.addEventListener('input', onInput);
	el.addEventListener('keydown', onKey);
	const unsubscribe = audio.subscribe(render);

	return () => {
		unsubscribe();
		el.removeEventListener('click', onClick);
		el.removeEventListener('input', onInput);
		el.removeEventListener('keydown', onKey);
	};
}
