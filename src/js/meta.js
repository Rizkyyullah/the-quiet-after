// Pure page-metadata builder shared by the runtime router and the build plugin.

const attr = (s = '') =>
	String(s)
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;');

export const absoluteUrl = (site, base, p = '') =>
	`${site.siteUrl.replace(/\/+$/, '')}${base}${p}`;

export function metaFor(name, { site, poems = [], slug } = {}) {
	const author = { '@type': 'Person', name: site.author.pseudonym };
	const common = { image: site.ogImage, type: 'website' };

	switch (name) {
		case 'home':
			return {
				...common,
				path: '',
				title: `${site.name} — ${site.tagline}`,
				description: site.description,
				jsonLd: {
					'@context': 'https://schema.org',
					'@type': 'WebSite',
					name: site.name,
					description: site.description,
					inLanguage: 'en',
					author,
				},
			};
		case 'writings':
			return {
				...common,
				path: 'writings/',
				title: `Writings — ${site.name}`,
				description: `The complete collection of poems by ${site.author.pseudonym}: existence, human emotions and inner reflections.`,
				jsonLd: {
					'@context': 'https://schema.org',
					'@type': 'CollectionPage',
					name: 'Writings',
					inLanguage: 'en',
					author,
				},
			};
		case 'listen':
			return {
				...common,
				path: 'listen/',
				title: `Listen — ${site.name}`,
				description: `Poems narrated in ${site.author.pseudonym}'s own voice, with quiet ambient soundscapes.`,
			};
		case 'about':
			return {
				...common,
				path: 'about/',
				title: `About — ${site.name}`,
				description: `The philosophy, principles and manifesto behind ${site.name}.`,
				jsonLd: {
					'@context': 'https://schema.org',
					'@type': 'AboutPage',
					name: `About ${site.name}`,
					inLanguage: 'en',
				},
			};
		case 'poem': {
			const poem = poems.find(p => p.slug === slug);
			if (!poem) return metaFor('notfound', { site, poems });
			return {
				path: `writings/${poem.slug}/`,
				title: `${poem.title} — ${site.name}`,
				description: poem.description,
				image: poem.cover?.src ?? site.ogImage,
				type: 'article',
				lastmod: poem.publishedAt,
				jsonLd: {
					'@context': 'https://schema.org',
					'@type': 'CreativeWork',
					genre: 'Poetry',
					name: poem.title,
					headline: poem.title,
					description: poem.description,
					datePublished: poem.publishedAt,
					inLanguage: 'en',
					author,
					isPartOf: { '@type': 'WebSite', name: site.name },
				},
			};
		}
		default:
			return {
				...common,
				path: '404/',
				title: `Not found — ${site.name}`,
				description: 'This page has gone quiet.',
				noindex: true,
			};
	}
}

export function headTags(meta, site, base) {
	const url = absoluteUrl(site, base, meta.path);
	const image = absoluteUrl(site, base, meta.image);
	const tags = [
		`<title data-seo>${attr(meta.title)}</title>`,
		`<meta data-seo name="description" content="${attr(meta.description)}" />`,
		meta.noindex
			? `<meta data-seo name="robots" content="noindex" />`
			: `<link data-seo rel="canonical" href="${url}" />`,
		`<meta data-seo property="og:site_name" content="${attr(site.name)}" />`,
		`<meta data-seo property="og:type" content="${meta.type}" />`,
		`<meta data-seo property="og:title" content="${attr(meta.title)}" />`,
		`<meta data-seo property="og:description" content="${attr(meta.description)}" />`,
		`<meta data-seo property="og:url" content="${url}" />`,
		`<meta data-seo property="og:image" content="${image}" />`,
		`<meta data-seo name="twitter:card" content="summary_large_image" />`,
	];
	if (meta.jsonLd) {
		tags.push(
			`<script data-seo type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`,
		);
	}
	return tags.join('\n    ');
}
