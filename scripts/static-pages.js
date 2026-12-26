// Build-time plugin: writes one pre-rendered HTML shell per route (unique SEO head),
// plus 404.html, sitemap.xml and robots.txt, so nested URLs load directly on static hosts.
import fs from 'node:fs';
import path from 'node:path';
import { metaFor, headTags, absoluteUrl } from '../src/js/meta.js';

const readJson = (root, name) =>
	JSON.parse(fs.readFileSync(path.join(root, 'public/data', name), 'utf8'));

export function staticPages() {
	let config;
	return {
		name: 'tqa-static-pages',
		apply: 'build',
		configResolved(resolved) {
			config = resolved;
		},
		closeBundle() {
			const outDir = path.resolve(config.root, config.build.outDir);
			const base = config.base;
			const site = readJson(config.root, 'site.json');
			const { poems } = readJson(config.root, 'poems.json');
			const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
			const seoBlock = /<!-- seo:start -->[\s\S]*?<!-- seo:end -->/;

			const write = (file, meta) => {
				const html = template.replace(seoBlock, headTags(meta, site, base));
				const target = path.join(outDir, file);
				fs.mkdirSync(path.dirname(target), { recursive: true });
				fs.writeFileSync(target, html);
			};

			const routes = [
				metaFor('home', { site, poems }),
				metaFor('writings', { site, poems }),
				metaFor('listen', { site, poems }),
				metaFor('about', { site, poems }),
				...poems.map(p => metaFor('poem', { site, poems, slug: p.slug })),
			];

			routes.forEach(meta => write(path.join(meta.path, 'index.html'), meta));
			write('404.html', metaFor('notfound', { site, poems }));

			const urls = routes
				.map(
					m =>
						`  <url><loc>${absoluteUrl(site, base, m.path)}</loc>${m.lastmod ? `<lastmod>${m.lastmod}</lastmod>` : ''}</url>`,
				)
				.join('\n');
			fs.writeFileSync(
				path.join(outDir, 'sitemap.xml'),
				`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
			);
			fs.writeFileSync(
				path.join(outDir, 'robots.txt'),
				`User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(site, base, 'sitemap.xml')}\n`,
			);
		},
	};
}
