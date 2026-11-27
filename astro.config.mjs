// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	site: 'https://schulwegplan.de',
	output: 'static',
	trailingSlash: 'always',
	integrations: [
		starlight({
			title: 'SchulwegNAVI',
			description:
				'Schulisches Mobilitätsmanagement für Kommunen und Schulen: Grundlagen, Leitfäden und Bausteine für selbstständige Schulwege.',
			defaultLocale: 'root',
			locales: { root: { label: 'Deutsch', lang: 'de' } },
			// Platzhalter-Logo (Kompass). Wird in Phase 5 durch den Elch ersetzt.
			logo: { src: './src/assets/logo.svg' },
			favicon: '/favicon.svg',
			credits: false,
			lastUpdated: false,
			customCss: ['@fontsource/atkinson-hyperlegible/400.css', '@fontsource/atkinson-hyperlegible/700.css', './src/styles/tokens.css'],
			components: {
				Header: './src/components/Kopfzeile.astro',
				PageTitle: './src/components/Seitentitel.astro',
				Footer: './src/components/Fusszeile.astro',
			},
			routeMiddleware: './src/seitenleiste.ts',
			sidebar: [
				{ label: 'Grundlagen', items: [{ autogenerate: { directory: 'grundlagen' } }] },
				{ label: 'für Kommunen', items: [{ autogenerate: { directory: 'kommunen' } }] },
				{ label: 'für Schulen', items: [{ autogenerate: { directory: 'schulen' } }] },
				{ label: 'Bausteine-Katalog', link: '/bausteine/' },
			],
		}),
	],
});
