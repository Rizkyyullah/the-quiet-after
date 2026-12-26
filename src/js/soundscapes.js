// Procedural ambient soundscapes built with the Web Audio API.
// Original sound, generated live: no files are downloaded and nothing needs a licence.

const noiseCache = new WeakMap();

function noiseBuffer(ctx, type) {
	let cache = noiseCache.get(ctx);
	if (!cache) noiseCache.set(ctx, (cache = {}));
	if (cache[type]) return cache[type];

	const length = ctx.sampleRate * 5;
	const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
	for (let ch = 0; ch < 2; ch++) {
		const d = buffer.getChannelData(ch);
		let b0 = 0,
			b1 = 0,
			b2 = 0,
			b3 = 0,
			b4 = 0,
			b5 = 0,
			b6 = 0,
			last = 0;
		for (let i = 0; i < length; i++) {
			const w = Math.random() * 2 - 1;
			if (type === 'white') {
				d[i] = w * 0.5;
			} else if (type === 'pink') {
				b0 = 0.99886 * b0 + w * 0.0555179;
				b1 = 0.99332 * b1 + w * 0.0750759;
				b2 = 0.969 * b2 + w * 0.153852;
				b3 = 0.8665 * b3 + w * 0.3104856;
				b4 = 0.55 * b4 + w * 0.5329522;
				b5 = -0.7616 * b5 - w * 0.016898;
				d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
				b6 = w * 0.115926;
			} else {
				last = (last + 0.02 * w) / 1.02;
				d[i] = last * 3.5;
			}
		}
	}
	cache[type] = buffer;
	return buffer;
}

// A tiny toolkit that tracks every node it starts so stop() can release them all.
function createKit(ctx) {
	const out = ctx.createGain();
	const sources = [];
	const timers = new Set();
	const disposers = [];
	let stopped = false;

	const kit = {
		ctx,
		out,
		noise(type) {
			const s = ctx.createBufferSource();
			s.buffer = noiseBuffer(ctx, type);
			s.loop = true;
			s.start(ctx.currentTime, Math.random() * 4);
			sources.push(s);
			return s;
		},
		osc(type, freq, detune = 0) {
			const o = ctx.createOscillator();
			o.type = type;
			o.frequency.value = freq;
			o.detune.value = detune;
			o.start();
			sources.push(o);
			return o;
		},
		filter(type, freq, q = 0.7) {
			const f = ctx.createBiquadFilter();
			f.type = type;
			f.frequency.value = freq;
			f.Q.value = q;
			return f;
		},
		gain(value) {
			const g = ctx.createGain();
			g.gain.value = value;
			return g;
		},
		lfo(freq, depth, param) {
			const g = kit.gain(depth);
			kit.osc('sine', freq).connect(g);
			g.connect(param);
		},
		every(min, max, fn) {
			const schedule = () => {
				const id = setTimeout(
					() => {
						timers.delete(id);
						if (stopped) return;
						fn();
						schedule();
					},
					min + Math.random() * (max - min),
				);
				timers.add(id);
			};
			schedule();
		},
		onStop(fn) {
			disposers.push(fn);
		},
		stop() {
			stopped = true;
			timers.forEach(clearTimeout);
			timers.clear();
			sources.forEach(s => {
				try {
					s.stop();
				} catch {
					/* already stopped */
				}
			});
			disposers.forEach(fn => fn());
			out.disconnect();
		},
	};
	return kit;
}

// A short filtered noise burst: rain drops, drips and vinyl dust.
function grain(k, { low, high, level, decay, q = 8, dest = k.out }) {
	const { ctx } = k;
	const s = ctx.createBufferSource();
	s.buffer = noiseBuffer(ctx, 'white');
	const f = k.filter('bandpass', low + Math.random() * (high - low), q);
	const g = k.gain(0);
	const p = ctx.createStereoPanner();
	p.pan.value = Math.random() * 1.6 - 0.8;
	s.connect(f).connect(g).connect(p).connect(dest);
	const t = ctx.currentTime;
	g.gain.setValueAtTime(level, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
	s.start(t, Math.random() * 4, decay + 0.05);
}

function tone(k, { freq, peak, attack, release, dest = k.out, partial = 0 }) {
	const { ctx } = k;
	const t = ctx.currentTime;
	const g = k.gain(0);
	g.connect(dest);
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(peak, t + attack);
	g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
	[freq, partial ? freq * partial : 0].filter(Boolean).forEach((f, i) => {
		const o = ctx.createOscillator();
		o.type = 'sine';
		o.frequency.value = f;
		const og = k.gain(i === 0 ? 1 : 0.22);
		o.connect(og).connect(g);
		o.start(t);
		o.stop(t + attack + release + 0.1);
	});
}

const pick = list => list[Math.floor(Math.random() * list.length)];

const generators = {
	rain(k) {
		const hiss = k.gain(0.32);
		k.noise('pink')
			.connect(k.filter('highpass', 500))
			.connect(k.filter('lowpass', 6500))
			.connect(hiss)
			.connect(k.out);
		const body = k.gain(0.5);
		k.noise('brown')
			.connect(k.filter('lowpass', 420))
			.connect(body)
			.connect(k.out);
		k.lfo(0.05, 0.08, hiss.gain);
		k.every(40, 140, () =>
			grain(k, {
				low: 1800,
				high: 5200,
				level: 0.04 + Math.random() * 0.07,
				decay: 0.03 + Math.random() * 0.05,
			}),
		);
		k.every(1600, 4200, () =>
			grain(k, { low: 600, high: 1100, level: 0.1, decay: 0.14, q: 12 }),
		);
	},

	drone(k) {
		const lp = k.filter('lowpass', 520, 0.9);
		const pad = k.gain(0.13);
		lp.connect(pad).connect(k.out);
		[
			[55, 'sine', 0, 0.6],
			[82.41, 'sine', 4, 0.38],
			[110, 'triangle', -6, 0.16],
			[110, 'sine', 7, 0.24],
			[164.81, 'sine', -3, 0.1],
		].forEach(([freq, type, detune, level]) => {
			const g = k.gain(level);
			k.osc(type, freq, detune).connect(g).connect(lp);
			k.lfo(0.02 + Math.random() * 0.05, level * 0.4, g.gain);
		});
		k.lfo(0.03, 260, lp.frequency);
		const windFilter = k.filter('bandpass', 380, 0.6);
		const wind = k.gain(0.22);
		k.noise('brown').connect(windFilter).connect(wind).connect(k.out);
		k.lfo(0.04, 160, windFilter.frequency);
		k.lfo(0.06, 0.1, wind.gain);
		k.every(7000, 14000, () =>
			tone(k, {
				freq: pick([659.25, 880, 987.77, 1318.5]),
				peak: 0.018,
				attack: 3,
				release: 6,
			}),
		);
	},

	shore(k) {
		const lp = k.filter('lowpass', 520, 0.5);
		const swell = k.gain(0.45);
		k.noise('brown').connect(lp).connect(swell).connect(k.out);
		k.lfo(0.075, 0.3, swell.gain);
		k.lfo(0.031, 0.12, swell.gain);
		k.lfo(0.075, 380, lp.frequency);
		const foam = k.gain(0.05);
		k.noise('pink')
			.connect(k.filter('highpass', 2200))
			.connect(foam)
			.connect(k.out);
		k.lfo(0.075, 0.04, foam.gain);
	},

	letters(k) {
		const room = k.gain(0.18);
		k.noise('brown')
			.connect(k.filter('lowpass', 260))
			.connect(room)
			.connect(k.out);
		const padFilter = k.filter('lowpass', 900);
		padFilter.connect(k.out);
		[110, 164.81, 220].forEach(f => {
			const g = k.gain(0.035);
			k.osc('sine', f).connect(g).connect(padFilter);
			k.lfo(0.03 + Math.random() * 0.04, 0.015, g.gain);
		});

		const delay = k.ctx.createDelay(2);
		delay.delayTime.value = 0.42;
		const feedback = k.gain(0.36);
		const wet = k.gain(0.5);
		delay.connect(k.filter('lowpass', 2400)).connect(feedback).connect(delay);
		delay.connect(wet).connect(k.out);
		k.onStop(() => delay.disconnect());

		k.every(25, 220, () =>
			grain(k, {
				low: 2500,
				high: 7000,
				level: 0.015 + Math.random() ** 3 * 0.12,
				decay: 0.004 + Math.random() * 0.01,
				q: 2,
			}),
		);
		k.every(3500, 8500, () => {
			const freq = pick([220, 261.63, 293.66, 329.63, 392, 440]);
			tone(k, { freq, peak: 0.05, attack: 0.015, release: 3.8, partial: 2.76 });
			tone(k, { freq, peak: 0.03, attack: 0.015, release: 3.8, dest: delay });
		});
	},
};

export function createSoundscape(ctx, name) {
	const build = generators[name];
	if (!build) throw new Error(`Unknown soundscape "${name}"`);
	const kit = createKit(ctx);
	build(kit);
	return { output: kit.out, stop: kit.stop };
}
