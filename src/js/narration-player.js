// Narration player UI for one poem. All playback goes through the AudioManager.
import { audio } from './audio-manager.js';
import { esc, icons } from './components.js';
import { formatTime } from './data.js';

const MESSAGES = {
	loading: 'Loading the recording…',
	ended: 'The recording has ended. Press play to hear it again.',
};

export function mountNarrationPlayer(
	el,
	poem,
	{ onFollowChange, hasSync = false } = {},
) {
	const available = audio.hasNarration(poem);
	const off = available ? '' : 'disabled aria-disabled="true"';
	const knownDuration = poem.narration?.duration ?? 0;

	el.innerHTML = `
    <section class="border border-charcoal bg-obsidian p-6 sm:p-8" aria-label="Voice narration" data-testid="narration-player">
      <div class="flex items-center justify-between gap-4">
        <p class="eyebrow">Voice narration</p>
        <span class="meta" data-testid="narration-availability">${available ? 'Author’s recording' : 'Not yet recorded'}</span>
      </div>
      ${
				available
					? ''
					: `<div class="mt-6 border-l border-gold/60 pl-5" data-testid="narration-unavailable">
              <p class="font-serif text-[1.35rem] italic leading-snug text-parchment">The author’s recording of this poem has not been released yet.</p>
              <p class="mt-3 text-sm leading-relaxed text-ash">Nothing here is generated or imitated. Until the voice arrives, read the poem aloud in your own — or let a soundscape keep you company.</p>
            </div>`
			}
      <div class="mt-7 flex items-center gap-5 ${available ? '' : 'opacity-40'}">
        <button type="button" class="play-btn play-btn--lg" data-act="toggle" data-testid="narration-play-btn" ${off}
          aria-label="${available ? `Play narration of ${esc(poem.title)}` : 'Narration unavailable'}">${icons.play}</button>
        <div class="min-w-0 flex-1">
          <label class="sr-only" for="narration-seek">Narration progress</label>
          <input id="narration-seek" type="range" min="0" max="1000" step="1" value="0" class="range" data-el="seek" data-testid="narration-progress-bar" ${off} />
          <div class="meta mt-1.5 flex justify-between tabular-nums">
            <span data-el="current" data-testid="narration-current-time">0:00</span>
            <span data-el="duration" data-testid="narration-duration">${knownDuration ? formatTime(knownDuration) : '--:--'}</span>
          </div>
        </div>
      </div>
      <div class="mt-5 flex items-center gap-3 ${available ? '' : 'opacity-40'}">
        <button type="button" class="icon-btn" data-act="mute" data-testid="narration-mute-btn" ${off} aria-label="Mute narration">${icons.volume}</button>
        <label class="sr-only" for="narration-volume">Narration volume</label>
        <input id="narration-volume" type="range" min="0" max="100" step="1" class="range" data-el="volume" data-testid="narration-volume-slider" ${off} />
      </div>
      ${
				available && hasSync
					? `<label class="mt-5 flex cursor-pointer items-center gap-3 text-[13px] text-ash">
              <input type="checkbox" class="check" data-el="follow" data-testid="narration-follow-toggle" checked />
              Follow the voice through the poem
            </label>`
					: ''
			}
      <p class="mt-4 min-h-[1.25rem] text-sm text-ash" data-el="message" role="status" data-testid="narration-message"></p>
    </section>`;

	if (!available) return () => {};

	const q = name => el.querySelector(`[data-el="${name}"]`);
	const toggle = el.querySelector('[data-act="toggle"]');
	const mute = el.querySelector('[data-act="mute"]');
	const seek = q('seek');
	const volume = q('volume');
	let dragging = false;

	const onClick = e => {
		const act = e.target.closest('[data-act]')?.dataset.act;
		if (act === 'toggle') audio.toggleNarration(poem);
		if (act === 'mute') audio.toggleNarrationMute();
	};
	const onInput = e => {
		if (e.target === seek) {
			dragging = true;
			seek.style.setProperty('--fill', `${seek.value / 10}%`);
		}
		if (e.target === volume) audio.setNarrationVolume(volume.value / 100);
		if (e.target.dataset.el === 'follow') onFollowChange?.(e.target.checked);
	};
	const onChange = e => {
		if (e.target !== seek) return;
		dragging = false;
		const n = audio.state.narration;
		if (audio.isCurrent(poem) && n.duration)
			audio.seekNarration((seek.value / 1000) * n.duration);
	};

	function render(s) {
		const n = s.narration;
		const mine = n.slug === poem.slug;
		const active = mine && ['playing', 'loading'].includes(n.status);
		toggle.innerHTML = active ? icons.pause : icons.play;
		toggle.setAttribute(
			'aria-label',
			`${active ? 'Pause' : 'Play'} narration of ${poem.title}`,
		);
		toggle.setAttribute('aria-pressed', String(active));
		const duration = mine ? n.duration : knownDuration;
		const time = mine ? n.currentTime : 0;
		q('current').textContent = formatTime(time);
		if (duration) q('duration').textContent = formatTime(duration);
		if (!dragging) {
			const frac = duration ? time / duration : 0;
			seek.value = String(Math.round(frac * 1000));
			seek.style.setProperty('--fill', `${frac * 100}%`);
		}
		seek.setAttribute(
			'aria-valuetext',
			`${formatTime(time)} of ${duration ? formatTime(duration) : 'unknown length'}`,
		);
		const level = n.muted ? 0 : Math.round(n.volume * 100);
		if (document.activeElement !== volume) volume.value = String(level);
		volume.style.setProperty('--fill', `${level}%`);
		volume.setAttribute('aria-valuetext', `${level} percent`);
		mute.innerHTML = n.muted ? icons.mute : icons.volume;
		mute.setAttribute(
			'aria-label',
			n.muted ? 'Unmute narration' : 'Mute narration',
		);
		mute.setAttribute('aria-pressed', String(n.muted));
		q('message').textContent = !mine ? '' : n.error || MESSAGES[n.status] || '';
	}

	el.addEventListener('click', onClick);
	el.addEventListener('input', onInput);
	el.addEventListener('change', onChange);
	const unsubscribe = audio.subscribe(render);

	return () => {
		unsubscribe();
		el.removeEventListener('click', onClick);
		el.removeEventListener('input', onInput);
		el.removeEventListener('change', onChange);
	};
}
