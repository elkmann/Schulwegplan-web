/**
 * Erzeugt die Vorschaubilder für soziale Medien (Open Graph, 1200×630) je Bereich:
 * public/medien/og/<bereich>.png
 * Aufruf (einmalig bzw. bei Designänderungen): node scripts/og-bilder.mjs
 * Text in Helvetica Neue (Systemschrift macOS); die Bilder werden committet.
 */
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = join(dirname(fileURLToPath(import.meta.url)), '..');
const ziel = join(W, 'public/medien/og');
mkdirSync(ziel, { recursive: true });

const elch = readFileSync(join(W, 'src/assets/elch.svg'));
const szene = readFileSync(join(W, 'public/medien/illustrationen/slider-4.svg'));
const geher = readFileSync(join(W, 'public/medien/illustrationen/peep-standing-26.svg'));

const bereiche = {
	start: { label: 'Schulisches Mobilitätsmanagement', farbe: '#f5e500' },
	grundlagen: { label: 'Grundlagen', farbe: '#2a7347' },
	kommunen: { label: 'für Kommunen', farbe: '#8b5e34' },
	schulen: { label: 'für Schulen', farbe: '#806000' },
	eltern: { label: 'für Eltern', farbe: '#2b6cb0' },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const [name, b] of Object.entries(bereiche)) {
	const hintergrund = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#ffffff"/>
  <rect x="640" y="0" width="560" height="630" fill="#fffbe0"/>
  <path d="M600 560 C 760 500, 820 600, 960 540 S 1150 450, 1240 480" fill="none" stroke="#f5e500" stroke-width="56" stroke-linecap="round"/>
  <rect x="0" y="0" width="1200" height="14" fill="${b.farbe}"/>
  <text x="72" y="300" font-family="Helvetica Neue, Helvetica, Arial" font-weight="700" font-size="76" fill="#1f1907">SchulwegNAVI</text>
  <text x="72" y="372" font-family="Helvetica Neue, Helvetica, Arial" font-size="38" fill="${b.farbe === '#f5e500' ? '#1f1907' : b.farbe}">${esc(b.label)}</text>
  <text x="72" y="560" font-family="Helvetica Neue, Helvetica, Arial" font-size="26" fill="#5c5c5c">schulwegplan.de</text>
</svg>`);
	const elchPng = await sharp(elch, { density: 300 }).resize(120, 120).png().toBuffer();
	const szenePng = await sharp(szene, { density: 150 }).resize({ width: 470 }).png().toBuffer();
	const geherPng = await sharp(geher, { density: 150 }).resize({ height: 330 }).png().toBuffer();
	await sharp(hintergrund)
		.composite([
			{ input: elchPng, left: 72, top: 96 },
			{ input: szenePng, left: 650, top: 170 },
			{ input: geherPng, left: 1060, top: 150 },
		])
		.png({ compressionLevel: 9 })
		.toFile(join(ziel, `${name}.png`));
	console.log('✓', name);
}
