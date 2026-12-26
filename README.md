# The Quiet After

_Some things are better heard in silence._

A personal poetry archive by **Auren Voss**. You can read the poems, listen to the author's own narration, and play quiet ambient soundscapes alongside either.

It's a static site built with **Vite, vanilla JavaScript (ES modules) and Tailwind CSS**. It has no backend and no framework. Two small libraries are used: [`motion`](https://motion.dev) for animation and [`lenis`](https://lenis.darkroom.engineering) for smooth scrolling.

---

## Setup

Requirements: Node 18+ and Yarn (or npm).

```bash
yarn install
yarn dev        # development server on http://localhost:3000
yarn build      # production build into dist/
yarn preview    # serve the production build on http://localhost:4173
```

---

## Project structure

```
the-quiet-after/
├── index.html                 # App shell (header, main, footer, audio dock)
├── public/
│   ├── favicon.svg            # Logo mark
│   ├── data/
│   │   ├── site.json          # Brand, pseudonym, statement, About copy, marquee lines
│   │   ├── poems.json         # All poems (content only)
│   │   └── audio.json         # Ambient soundscape configuration
│   └── assets/
│       ├── images/            # Optimised WebP photography
│       └── audio/
│           ├── narration/     # Author recordings + optional sync transcripts
│           └── ambient/       # Optional licensed/original ambient files
├── scripts/static-pages.js    # Build plugin: per-route HTML, 404, sitemap, robots
└── src/
    ├── css/main.css           # Tailwind layers + design tokens
    └── js/
        ├── main.js            # Boot + page lifecycle
        ├── router.js          # History-API routing (keeps audio alive between pages)
        ├── audio-manager.js   # The ONLY module that plays audio
        ├── soundscapes.js     # Procedural Web Audio soundscapes
        ├── narration-player.js / narration-sync.js
        ├── ambient-controls.js / ambient-dock.js
        ├── navigation.js / footer.js / components.js
        ├── motion-fx.js / smooth-scroll.js
        ├── meta.js            # Page titles, descriptions, Open Graph, JSON-LD
        └── pages/             # home, writings, poem, listen, about, notfound
```

Design tokens (Obsidian, Deep Black, Charcoal, Parchment, Soft White, Ash, Muted Gold) are defined in `tailwind.config.js` and as CSS variables in `src/css/main.css`.

---

## Content management

### Site settings: `public/data/site.json`

- `author.pseudonym`: the pen name shown across the site. Change it here only.
- `siteUrl`: **set this to your real domain before deploying.** It is used for canonical URLs, Open Graph tags, the sitemap and `robots.txt`. It is currently the placeholder `https://example.com`.
- `tagline`, `statement`, `heroIntro`, `marquee`, `about.*`: all editable copy.

### Adding a poem

Add an object to the `poems` array in `public/data/poems.json`. You don't need to change any UI code.

```json
{
  "id": "002",
  "slug": "a-url-friendly-title",
  "title": "A URL Friendly Title",
  "category": "Human Emotions",
  "description": "One or two sentences shown in lists and search results.",
  "publishedAt": "2027-01-15",
  "featured": false,
  "readingTime": "3 min read",
  "cover": {
    "src": "assets/images/your-image.webp",
    "alt": "Describe what the photograph shows.",
    "credit": "Photograph by …"
  },
  "narration": { "src": null, "duration": null, "sync": null },
  "ambientTrack": "the-last-shore",
  "stanzas": [
    ["First line of stanza one,", "second line."],
    ["First line of stanza two."]
  ]
}
```

- `category` must be one of: `Existence`, `Human Emotions`, `Inner Reflections`.
- `slug` must be lowercase letters, numbers and hyphens.
- Each inner array in `stanzas` is one stanza, and each string is one line. Stanza breaks and line breaks are kept exactly as written.
- `featured: true` puts the poem on the homepage. The first featured poem is used.
- Poems are ordered by `publishedAt`, newest first.
- `ambientTrack` is the soundscape suggested on the poem page. It must match an `id` in `audio.json`.
- Run `yarn build` again after adding a poem, so it gets its own pre-rendered page and sitemap entry.

---

## Adding narration (the author's voice)

1. Export the recording as **MP3 (128–192 kbps mono)** or **AAC/M4A**. Both are compressed and play on every browser.
2. Put it in `public/assets/audio/narration/`, for example `the-things-silence-knows.mp3`.
3. Update the poem:

```json
"narration": {
  "src": "assets/audio/narration/the-things-silence-knows.mp3",
  "duration": 142,
  "sync": { "src": "assets/audio/narration/the-things-silence-knows.vtt" }
}
```

- `duration` is in seconds. It is optional and used for display before the audio loads.
- If `src` is `null`, the site shows a clear "not yet recorded" state. Nothing is ever generated or imitated.
- Recordings are only downloaded when a visitor presses play.

### Synced text (word-by-word or line-by-line)

When `narration.sync.src` points to a timed transcript, the poem lights up with the voice: lines already spoken stay readable, the current line brightens, and in word mode the current word turns gold. Visitors can tap a line to jump the voice to it, and "Follow the voice" keeps the current line in view.

Supported formats:

- **WebVTT (`.vtt`)**: one cue per line or sentence for line sync, or one cue per word for word sync. Transcription tools such as Whisper, Descript, Premiere and YouTube's subtitle editor can export it.
- **JSON (`.json`)**: `[{ "start": 0.0, "end": 2.4, "text": "I have spent years" }, …]`

```
WEBVTT

00:00.000 --> 00:03.200
I have spent years trying to understand the world,

00:03.200 --> 00:05.000
only to discover
```

The cue text is matched to the poem's words automatically, so you never enter word positions by hand. The site detects word or line mode from the cue lengths. Small differences between the transcript and the poem are tolerated.

---

## Ambient music

`public/data/audio.json` defines the soundscapes. By default all four (Midnight Rain, Into the Unknown, The Last Shore, Forgotten Letters) are **original sounds generated live in the browser** with the Web Audio API (`src/js/soundscapes.js`). No files are downloaded and no licence is needed.

To use your own original or properly licensed recording for a track instead:

1. Put a seamless loop in `public/assets/audio/ambient/`, for example `midnight-rain.mp3`.
2. Set that track's `src` to `"assets/audio/ambient/midnight-rain.mp3"` and update `license`.

A track with `src` plays the file, and a track with `src: null` uses its `generator`. To add a new track, add another entry with a unique `id`. Its `generator` must be one of `rain`, `drone`, `shore` or `letters`, or you must supply a `src`.

### Audio rules (enforced by `audio-manager.js`)

- Nothing plays until a visitor presses play. There is no autoplay.
- Narration and ambient music are fully independent: separate play/pause, volume and mute.
- Starting a narration always stops the previous one, so narrations never overlap.
- Only one ambient track plays at a time. Switching fades the old track out before the new one fades in.
- All volume changes are smoothed.
- If "Soften the music while the voice speaks" is on, the music dips while narration plays.
- Music and narration keep playing while you move between pages, because the site never reloads.
- Volume and track preferences are remembered in `localStorage`.
- Missing files, blocked playback and unsupported browsers show clear messages.

---

## Deployment

`yarn build` creates `dist/`. Each route (`/`, `/writings/`, `/writings/<slug>/`, `/listen/`, `/about/`) gets its own `index.html` with a unique title, description, canonical URL, Open Graph tags and JSON-LD. The build also creates `404.html`, `sitemap.xml` and `robots.txt`. Nested URLs therefore load directly on any static host.

### Netlify

`netlify.toml` is included. Connect the repository, or drag `dist/` into Netlify Drop.

- Build command: `yarn build`
- Publish directory: `dist`

### GitHub Pages

For a project site at `https://<user>.github.io/<repo>/`, build with the repository base path:

```bash
VITE_BASE=/<repo>/ yarn build
```

Then publish `dist/`, for example with the `actions/deploy-pages` workflow or by pushing `dist/` to a `gh-pages` branch. For a user site or custom domain, use the default base (`/`). Remember to set `siteUrl` in `site.json`.

---

## Accessibility and performance notes

- The site uses semantic landmarks and has a skip link. Everything works from the keyboard, focus states are visible, and audio controls have ARIA labels (tabs, radio group, `aria-pressed`, `aria-valuetext`).
- Text contrast is at least 4.5:1. Poem text is Parchment on near-black.
- `prefers-reduced-motion` turns off smooth scrolling, reveals, parallax, the marquee and the grain animation.
- All content stays readable if animations never run.
- Images are greyscale WebP files with explicit dimensions, and images below the fold are lazy-loaded. Fonts load with `display=swap`. For full independence from Google Fonts, self-host Cormorant Garamond and Inter in `public/assets/fonts/` and swap the `<link>` in `index.html`.

## Image credits

Atmospheric photographs come from Unsplash and Pexels and were converted to greyscale WebP. No photographs of the author are used.
