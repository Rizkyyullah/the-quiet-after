/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.js'],
	theme: {
		extend: {
			colors: {
				obsidian: '#111111',
				abyss: '#090909',
				charcoal: '#242321',
				parchment: '#D8D1C5',
				soft: '#EEEAE2',
				ash: '#8C8580',
				gold: '#A18C70',
				ink: '#141312',
			},
			fontFamily: {
				serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
				sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
			},
			transitionTimingFunction: {
				quiet: 'cubic-bezier(0.16, 1, 0.3, 1)',
			},
		},
	},
	plugins: [],
};
