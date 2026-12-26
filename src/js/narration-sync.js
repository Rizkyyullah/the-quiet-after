// Syncs the on-screen poem with the author's voice using a timed transcript
// (WebVTT or JSON cues). Cues can be one word or one sentence each; both are
// aligned to the poem's words automatically, so no manual word indexes are needed.
import { audio } from './audio-manager.js';
import { href } from './config.js';
import { scrollToElement } from './smooth-scroll.js';

const normalize = w =>
	w
		.toLowerCase()
		.replace(/[’‘]/g, "'")
		.replace(/[^a-z0-9']/g, '');

function toSeconds(stamp) {
	const parts = stamp.trim().replace(',', '.').split(':').map(Number);
	return parts.reduce((acc, n) => acc * 60 + n, 0);
}

export function parseCues(text, src) {
	if (src.endsWith('.json')) {
		const data = JSON.parse(text);
		return (Array.isArray(data) ? data : (data.cues ?? [])).map(c => ({
			start: Number(c.start),
			end: Number(c.end),
			text: String(c.text ?? ''),
		}));
	}
	return text
		.replace(/\r/g, '')
		.split(/\n{2,}/)
		.map(block => {
			const lines = block.split('\n');
			const i = lines.findIndex(l => l.includes('-->'));
			if (i < 0) return null;
			const [a, b] = lines[i].split('-->');
			const words = lines
				.slice(i + 1)
				.join(' ')
				.replace(/<[^>]+>/g, '')
				.trim();
			return words
				? {
						start: toSeconds(a),
						end: toSeconds(b.trim().split(/\s+/)[0]),
						text: words,
					}
				: null;
		})
		.filter(Boolean);
}

// Walk cues and poem words together, tolerating small transcript differences.
function align(cues, words) {
	const tokens = words.map(w => normalize(w.textContent));
	let pos = 0;
	return cues.map(cue => {
		const from = pos;
		cue.text
			.split(/\s+/)
			.map(normalize)
			.filter(Boolean)
			.forEach(tok => {
				const hit = tokens.indexOf(tok, pos);
				pos =
					hit >= 0 && hit - pos < 6
						? hit + 1
						: Math.min(pos + 1, tokens.length);
			});
		return { ...cue, from, to: Math.max(from, pos - 1) };
	});
}

export function createSync(poemEl, poem) {
	const src = poem.narration?.sync?.src;
	if (!src || !audio.hasNarration(poem))
		return { available: false, setFollow() {}, destroy() {} };

	const words = [...poemEl.querySelectorAll('.w')];
	const lines = [...poemEl.querySelectorAll('.line')];
	let cues = null;
	let loading = null;
	let raf = 0;
	let last = -2;
	let follow = true;
	let currentLine = null;

	const load = () =>
		(loading ??= fetch(href(src))
			.then(r => {
				if (!r.ok) throw new Error(`Sync file missing (${r.status})`);
				return r.text();
			})
			.then(text => {
				cues = align(parseCues(text, src), words);
				const avg =
					cues.reduce((n, c) => n + c.to - c.from + 1, 0) / (cues.length || 1);
				poemEl.classList.add(avg <= 1.6 ? 'sync-word' : 'sync-line');
				paint(true);
			})
			.catch(err => {
				console.warn('[sync]', err.message);
				cues = [];
			}));

	function cueAt(t) {
		let idx = -1;
		for (let i = 0; i < cues.length; i++) {
			if (cues[i].start <= t) idx = i;
			else break;
		}
		return idx;
	}

	function paint(force = false) {
		if (!cues?.length) return;
		const idx = cueAt(audio.narrationTime());
		if (idx === last && !force) return;
		last = idx;
		const cue = cues[idx];
		const speaking = cue && audio.narrationTime() <= cue.end + 0.35;
		words.forEach((w, i) => {
			w.classList.toggle('is-past', Boolean(cue) && i < cue.from);
			w.classList.toggle(
				'is-spoken',
				Boolean(speaking) && i >= cue.from && i <= cue.to,
			);
		});
		const activeLine = speaking ? words[cue.from]?.closest('.line') : null;
		lines.forEach(l => {
			l.classList.toggle('is-current', l === activeLine);
			l.classList.toggle(
				'is-past',
				Boolean(cue) &&
					!l.contains(words[cue.to]) &&
					l.compareDocumentPosition(words[cue.to]) &
						Node.DOCUMENT_POSITION_FOLLOWING,
			);
		});
		if (activeLine && activeLine !== currentLine && follow)
			scrollToElement(activeLine, -window.innerHeight * 0.4);
		currentLine = activeLine ?? currentLine;
	}

	const loop = () => {
		paint();
		raf = requestAnimationFrame(loop);
	};

	const unsubscribe = audio.subscribe(s => {
		const n = s.narration;
		const mine = n.slug === poem.slug && n.status !== 'idle';
		if (mine) load();
		poemEl.classList.toggle(
			'is-syncing',
			mine && n.status !== 'ended' && Boolean(cues?.length),
		);
		cancelAnimationFrame(raf);
		if (mine && n.status === 'playing') raf = requestAnimationFrame(loop);
		else if (mine) paint(true);
	});

	// Tapping a line jumps the voice to it once the transcript is loaded.
	const onClick = e => {
		const line = e.target.closest('.line');
		if (!line || !cues?.length || !audio.isCurrent(poem)) return;
		const first = words.indexOf(line.querySelector('.w'));
		const cue = cues.find(c => c.to >= first);
		if (cue) audio.seekNarration(cue.start);
	};
	poemEl.addEventListener('click', onClick);

	return {
		available: true,
		setFollow(value) {
			follow = value;
		},
		destroy() {
			unsubscribe();
			cancelAnimationFrame(raf);
			poemEl.removeEventListener('click', onClick);
		},
	};
}
