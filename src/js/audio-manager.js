// Central AudioManager: the only module that creates or plays audio.
// Two independent systems — voice narration (one HTMLAudioElement) and ambient
// music (one Web Audio graph) — share a single observable state object.
import { href } from './config.js';
import { createSoundscape } from './soundscapes.js';

const PREFS_KEY = 'tqa-audio-prefs';
const DUCK_LEVEL = 0.4;

const readPrefs = () => {
	try {
		return JSON.parse(localStorage.getItem(PREFS_KEY)) ?? {};
	} catch {
		return {};
	}
};
const prefs = readPrefs();
const clamp = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0));
const wait = ms => new Promise(r => setTimeout(r, ms));

const state = {
	tracks: [],
	narration: {
		slug: null,
		title: null,
		status: 'idle',
		currentTime: 0,
		duration: 0,
		volume: prefs.narrationVolume ?? 0.9,
		muted: false,
		error: '',
	},
	ambient: {
		trackId: prefs.trackId ?? null,
		status: 'idle',
		volume: prefs.ambientVolume ?? 0.45,
		muted: false,
		duck: prefs.duck ?? true,
		error: '',
	},
};

const listeners = new Set();
const emit = () => listeners.forEach(fn => fn(state));
const setNarration = patch => {
	Object.assign(state.narration, patch);
	emit();
};
const setAmbient = patch => {
	Object.assign(state.ambient, patch);
	emit();
};
const savePrefs = () => {
	try {
		localStorage.setItem(
			PREFS_KEY,
			JSON.stringify({
				trackId: state.ambient.trackId,
				ambientVolume: state.ambient.volume,
				duck: state.ambient.duck,
				narrationVolume: state.narration.volume,
			}),
		);
	} catch {
		/* storage unavailable: preferences simply won't persist */
	}
};

/* ---------- Voice narration ---------- */

let voice = null;

function voiceElement() {
	if (voice) return voice;
	voice = new Audio();
	voice.preload = 'none';
	voice.addEventListener('loadedmetadata', () =>
		setNarration({ duration: voice.duration || state.narration.duration }),
	);
	voice.addEventListener('timeupdate', () =>
		setNarration({ currentTime: voice.currentTime }),
	);
	voice.addEventListener('waiting', () => setNarration({ status: 'loading' }));
	voice.addEventListener('playing', () => {
		setNarration({ status: 'playing', error: '' });
		applyAmbientLevel();
	});
	voice.addEventListener('pause', () => {
		if (state.narration.status !== 'error')
			setNarration({ status: voice.ended ? 'ended' : 'paused' });
		applyAmbientLevel();
	});
	voice.addEventListener('error', () => {
		if (!voice.getAttribute('src')) return;
		setNarration({
			status: 'error',
			error: 'The recording could not be loaded.',
		});
		applyAmbientLevel();
	});
	return voice;
}

/* ---------- Ambient music ---------- */

let ctx = null;
let master = null;
let current = null; // { id, stop }
let ambientOp = 0; // guards against overlapping play/pause/switch requests

function ensureContext() {
	if (ctx) return ctx;
	const AudioCtx = window.AudioContext || window.webkitAudioContext;
	if (!AudioCtx)
		throw new Error('This browser does not support ambient sound.');
	ctx = new AudioCtx();
	master = ctx.createGain();
	master.gain.value = 0;
	master.connect(ctx.destination);
	return ctx;
}

function ambientLevel() {
	const a = state.ambient;
	if (a.muted || a.status !== 'playing') return 0;
	const ducked = a.duck && state.narration.status === 'playing';
	return a.volume * (ducked ? DUCK_LEVEL : 1);
}

function applyAmbientLevel(seconds = 0.4) {
	if (!master) return;
	master.gain.cancelScheduledValues(ctx.currentTime);
	master.gain.setTargetAtTime(ambientLevel(), ctx.currentTime, seconds / 3);
}

function startSource(track) {
	if (track.src) {
		const el = new Audio(href(track.src));
		el.loop = true;
		const node = ctx.createMediaElementSource(el);
		node.connect(master);
		return {
			id: track.id,
			ready: el.play(),
			stop() {
				el.pause();
				el.removeAttribute('src');
				el.load();
				node.disconnect();
			},
		};
	}
	const scape = createSoundscape(ctx, track.generator);
	scape.output.connect(master);
	return { id: track.id, ready: Promise.resolve(), stop: scape.stop };
}

async function fadeOutAndStop() {
	if (!current) return;
	master.gain.cancelScheduledValues(ctx.currentTime);
	master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
	await wait(550);
	current?.stop();
	current = null;
}

/* ---------- Public API ---------- */

export const audio = {
	get state() {
		return state;
	},

	subscribe(fn) {
		listeners.add(fn);
		fn(state);
		return () => listeners.delete(fn);
	},

	setTracks(tracks) {
		state.tracks = tracks;
		if (!tracks.some(t => t.id === state.ambient.trackId))
			state.ambient.trackId = tracks[0]?.id ?? null;
		emit();
	},

	hasNarration: poem => Boolean(poem?.narration?.src),
	isCurrent: poem => Boolean(poem) && state.narration.slug === poem.slug,
	narrationTime: () => voice?.currentTime ?? 0,

	async playNarration(poem) {
		if (!audio.hasNarration(poem)) return;
		const el = voiceElement();
		if (state.narration.slug !== poem.slug) {
			el.pause(); // starting a new narration always stops the previous one
			el.src = href(poem.narration.src);
			el.load();
			setNarration({
				slug: poem.slug,
				title: poem.title,
				currentTime: 0,
				duration: poem.narration.duration ?? 0,
				error: '',
			});
		}
		return audio.resumeNarration();
	},

	async resumeNarration() {
		if (!voice || !state.narration.slug) return;
		voice.volume = state.narration.volume;
		voice.muted = state.narration.muted;
		setNarration({ status: 'loading', error: '' });
		try {
			await voice.play();
		} catch (err) {
			if (err?.name === 'AbortError') return;
			const blocked = err?.name === 'NotAllowedError';
			setNarration({
				status: blocked ? 'blocked' : 'error',
				error: blocked
					? 'Your browser held the recording back. Press play once more.'
					: 'The recording could not be played.',
			});
		}
	},

	pauseNarration() {
		voice?.pause();
	},

	toggleNarration(poem) {
		const active =
			audio.isCurrent(poem) &&
			['playing', 'loading'].includes(state.narration.status);
		return active ? audio.pauseNarration() : audio.playNarration(poem);
	},

	seekNarration(seconds) {
		if (!voice || !state.narration.slug) return;
		const max = voice.duration || state.narration.duration || 0;
		voice.currentTime = clamp(seconds, 0, max);
		setNarration({ currentTime: voice.currentTime });
	},

	setNarrationVolume(value) {
		const volume = clamp(value, 0, 1);
		setNarration({ volume, muted: volume === 0 });
		if (voice) {
			voice.volume = volume;
			voice.muted = state.narration.muted;
		}
		savePrefs();
	},

	toggleNarrationMute() {
		const muted = !state.narration.muted;
		if (!muted && state.narration.volume === 0) state.narration.volume = 0.6;
		setNarration({ muted });
		if (voice) {
			voice.muted = muted;
			voice.volume = state.narration.volume;
		}
	},

	async playAmbient(id = state.ambient.trackId) {
		const track = state.tracks.find(t => t.id === id);
		if (!track) return;
		const op = ++ambientOp;
		try {
			ensureContext();
			await ctx.resume(); // only ever called from a visitor's click, satisfying autoplay rules
		} catch (err) {
			setAmbient({
				status: 'error',
				error: err?.message || 'Ambient sound is unavailable in this browser.',
			});
			return;
		}
		if (current && current.id !== id) {
			await fadeOutAndStop(); // never let two ambient tracks overlap
			if (op !== ambientOp) return;
		}
		setAmbient({ trackId: id, status: 'starting', error: '' });
		savePrefs();
		if (!current) {
			try {
				current = startSource(track);
				await current.ready;
			} catch {
				current?.stop();
				current = null;
				setAmbient({
					status: 'error',
					error: 'This soundscape could not be played.',
				});
				return;
			}
		}
		if (op !== ambientOp) return;
		setAmbient({ status: 'playing' });
		applyAmbientLevel(1.6);
	},

	async pauseAmbient() {
		const op = ++ambientOp;
		setAmbient({ status: 'paused' });
		applyAmbientLevel(0.6);
		await wait(700);
		if (op !== ambientOp) return;
		current?.stop();
		current = null;
	},

	toggleAmbient(id = state.ambient.trackId) {
		const active = ['playing', 'starting'].includes(state.ambient.status);
		if (active && id === state.ambient.trackId) return audio.pauseAmbient();
		return audio.playAmbient(id);
	},

	selectAmbient(id) {
		if (['playing', 'starting'].includes(state.ambient.status))
			return audio.playAmbient(id);
		setAmbient({ trackId: id });
		savePrefs();
	},

	setAmbientVolume(value) {
		const volume = clamp(value, 0, 1);
		setAmbient({ volume, muted: volume === 0 });
		applyAmbientLevel(0.25);
		savePrefs();
	},

	toggleAmbientMute() {
		const muted = !state.ambient.muted;
		if (!muted && state.ambient.volume === 0) state.ambient.volume = 0.4;
		setAmbient({ muted });
		applyAmbientLevel(0.4);
	},

	setDuck(duck) {
		setAmbient({ duck: Boolean(duck) });
		applyAmbientLevel(0.6);
		savePrefs();
	},
};
