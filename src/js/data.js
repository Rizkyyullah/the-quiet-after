import { href } from './config.js';

const cache = new Map();

function load(name) {
	if (!cache.has(name)) {
		const request = fetch(href(`data/${name}.json`))
			.then(res => {
				if (!res.ok)
					throw new Error(`Could not load ${name}.json (${res.status})`);
				return res.json();
			})
			.catch(err => {
				cache.delete(name);
				throw err;
			});
		cache.set(name, request);
	}
	return cache.get(name);
}

async function getCategories() {
	const poems = await getPoems();

	return [...new Set(poems.map(poem => poem.category))];
}

export const CATEGORIES = await getCategories();

export const getSite = () => load('site');

export async function getPoems() {
	const data = await load('poems');
	const poems = Array.isArray(data?.poems) ? data.poems : [];
	return [...poems].sort((a, b) =>
		String(b.publishedAt).localeCompare(String(a.publishedAt)),
	);
}

export async function getAmbientTracks() {
	const data = await load('audio');
	return Array.isArray(data?.ambient) ? data.ambient : [];
}

export const toSlug = (s = '') =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/(^-|-$)/g, '');

export function formatDate(iso) {
	const d = new Date(`${iso}T00:00:00`);
	if (Number.isNaN(d.getTime())) return iso ?? '';
	return d.toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	});
}

export function formatTime(sec) {
	if (!Number.isFinite(sec) || sec <= 0) return '0:00';
	const m = Math.floor(sec / 60);
	const s = Math.floor(sec % 60);
	return `${m}:${String(s).padStart(2, '0')}`;
}
