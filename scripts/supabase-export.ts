/**
 * Supabase-Export: Tabelle `unterricht_aktionen` → src/data/bausteine.json
 *
 * Aufruf:  npm run supabase-export   (läuft auch automatisch vor `npm run build`)
 * Benötigt SUPABASE_URL und SUPABASE_SECRET_KEY in .env (nur lokal bzw. als GitHub-Secret!).
 *
 * - nur Einträge mit veroeffentlicht = true
 * - Volltext (beschreibung, material) nur für zugang = 'offen'; geschützte Bausteine
 *   erscheinen mit Vorschau, ihr Inhalt bleibt in Supabase (Bezahlschranke Phase 4)
 * - Bilder aus dem privaten Bucket `airtable` → public/medien/bausteine/<slug>.webp
 * - vereinheitlicht Filterwerte (Klassenstufen, Beteiligte, Handlungsfelder, Dauer)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ZIEL_JSON = join(WURZEL, 'src/data/bausteine.json');
const BILDER = join(WURZEL, 'public/medien/bausteine');

// ---------------------------------------------------------------- Zugang

function env(name: string): string | undefined {
	if (process.env[name]) return process.env[name];
	const datei = join(WURZEL, '.env');
	if (!existsSync(datei)) return undefined;
	return readFileSync(datei, 'utf8').match(new RegExp(`^${name}=(\\S+)\\s*$`, 'm'))?.[1];
}
const URL_ = env('SUPABASE_URL');
const KEY = env('SUPABASE_SECRET_KEY');

if (!URL_ || !KEY) {
	if (existsSync(ZIEL_JSON)) {
		console.warn('⚠ SUPABASE_SECRET_KEY fehlt – vorhandene src/data/bausteine.json wird weiterverwendet.');
		process.exit(0);
	}
	console.error('SUPABASE_URL / SUPABASE_SECRET_KEY fehlen (eintragen mit: zsh scripts/token-eintragen.sh supabase)');
	process.exit(1);
}
const kopf: Record<string, string> = { apikey: KEY };
if (KEY.startsWith('eyJ')) kopf.Authorization = `Bearer ${KEY}`; // alter service_role-JWT

// ---------------------------------------------------------------- Vereinheitlichung

/** Klassenstufen-Filter: Kita, 1–2, 3–4, 5–6, Eltern/Schulgemeinde */
function stufen(zielgruppe: string[]): string[] {
	const s = new Set<string>();
	for (const z of zielgruppe) {
		const k = Number(z.match(/Klasse (\d+)/)?.[1]);
		if (k === 1 || k === 2) s.add('1-2');
		else if (k === 3 || k === 4) s.add('3-4');
		else if (k === 5 || k === 6) s.add('5-6');
		else if (z === 'Kita') s.add('kita');
	}
	return [...s];
}

/** „Wer macht mit?“ – federführende Akteur:innen auf wenige Gruppen verdichtet */
const beteiligteRegeln: [RegExp, string][] = [
	[/lehrkraft|klasse|sportteam/i, 'Lehrkräfte'],
	[/eltern/i, 'Eltern'],
	[/schulleitung|schulteam|\bSL\b|\bSK\b/i, 'Schulleitung & Schulteam'],
	[/polizei/i, 'Polizei'],
	[/stadt/i, 'Kommune'],
	[/verkehrsbetrieb/i, 'Verkehrsbetrieb'],
	[/adac|adfc|vcd|verkehrswacht|feuerwehr/i, 'Verbände & Vereine'],
	[/nachbarschaft/i, 'Nachbarschaft'],
];
function beteiligte(federfuehrend: string | null): string[] {
	if (!federfuehrend) return [];
	const s = new Set<string>();
	for (const [muster, gruppe] of beteiligteRegeln) if (muster.test(federfuehrend)) s.add(gruppe);
	return [...s];
}

/** Handlungsfelder: Mischwerte wie „Elternarbeit / Schulumfeld“ werden zerlegt und vereinheitlicht */
const feldRegeln: [RegExp, string][] = [
	[/^unterricht/i, 'Unterricht'],
	[/verkehrssicherheit/i, 'Verkehrssicherheit'],
	[/eltern/i, 'Elternarbeit'],
	[/umfeld|orientierung/i, 'Schulumfeld'],
	[/placemaking/i, 'Placemaking'],
	[/sport|bewegung|gesundheit/i, 'Bewegung & Gesundheit'],
	[/kunst|musik|kreativ/i, 'Kunst & Kreativität'],
	[/nahverkehr/i, 'Öffentlicher Nahverkehr'],
	[/motivation|gamification/i, 'Motivation'],
	[/partizipation/i, 'Partizipation'],
	[/organisation|schulentwicklung/i, 'Schulentwicklung'],
	[/veranstaltung|event/i, 'Veranstaltungen'],
	[/nachhaltige/i, 'BNE'],
	[/soziales/i, 'Soziales Lernen'],
	[/kommunikation/i, 'Kommunikation'],
];
function handlungsfelder(roh: string | null): string[] {
	if (!roh) return [];
	const s = new Set<string>();
	for (const teil of roh.split(/[\/+]/).map((t) => t.trim()).filter(Boolean)) {
		const treffer = feldRegeln.find(([m]) => m.test(teil));
		s.add(treffer ? treffer[1] : teil);
	}
	return [...s];
}

const aufwandStufe: Record<string, number> = { Niedrig: 1, Mittel: 2, Hoch: 3, 'Sehr hoch': 4 };

/** Dauer lesbar machen und einer Filterkategorie zuordnen */
function dauer(wert: string | null, typ: string | null): { text: string | null; kategorie: string | null } {
	if (!typ) return { text: null, kategorie: null };
	if (typ === 'Kontinuierlich' || wert === 'CONT') return { text: 'fortlaufend', kategorie: 'fortlaufend' };
	const n = Number(String(wert).replace(',', '.'));
	if (!n) return { text: null, kategorie: null };
	const zahl = n === 0.5 ? '½' : String(n).replace('.', ',');
	let text: string, minuten: number;
	switch (typ) {
		case 'Minuten':
			text = `${zahl} Minuten`;
			minuten = n;
			break;
		case 'Stunden':
			text = `${zahl} ${n === 1 ? 'Stunde' : 'Stunden'}`;
			minuten = n * 60;
			break;
		case 'Unterrichtseinheit':
			text = `${zahl} ${n === 1 ? 'Unterrichtseinheit' : 'Unterrichtseinheiten'}`;
			minuten = n * 45;
			break;
		case 'Tag(e)':
			text = `${zahl} ${n <= 1 ? 'Tag' : 'Tage'}`;
			minuten = n * 60 * 6;
			break;
		case 'Woche':
			text = `${zahl} ${n === 1 ? 'Woche' : 'Wochen'}`;
			minuten = n * 60 * 6 * 5;
			break;
		default:
			return { text: `${wert} ${typ}`, kategorie: null };
	}
	const kategorie = minuten <= 60 ? 'kurz' : minuten <= 6 * 60 ? 'mittel' : 'lang';
	return { text, kategorie };
}

// ---------------------------------------------------------------- Export

async function main() {
	const felder = 'nummer,name,slug,kurzbeschreibung,beschreibung,schulstufe,zielgruppe,handlungsfeld,federfuehrend,aufwand,dauer_wert,dauer_typ,material,quelle_url,bild_pfad,zugang,updated_at';
	const res = await fetch(`${URL_}/rest/v1/unterricht_aktionen?select=${felder}&veroeffentlicht=eq.true&order=nummer.asc.nullslast`, { headers: kopf });
	if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
	const zeilen: any[] = await res.json();
	console.log(`${zeilen.length} veröffentlichte Bausteine gelesen.`);

	mkdirSync(BILDER, { recursive: true });
	const bausteine = [];
	let bilderNeu = 0;
	for (const z of zeilen) {
		const offen = z.zugang === 'offen';
		let bild: string | null = null;
		if (z.bild_pfad) {
			const datei = `${z.slug}.webp`;
			const ziel = join(BILDER, datei);
			if (!existsSync(ziel)) {
				const pfad = z.bild_pfad.split('/').map(encodeURIComponent).join('/');
				const b = await fetch(`${URL_}/storage/v1/object/airtable/${pfad}`, { headers: kopf });
				if (b.ok) {
					await sharp(Buffer.from(await b.arrayBuffer())).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(ziel);
					bilderNeu++;
				} else {
					console.warn(`⚠ Bild fehlt für „${z.name}“ (${b.status})`);
				}
			}
			if (existsSync(ziel)) bild = `/medien/bausteine/${datei}`;
		}
		const d = dauer(z.dauer_wert, z.dauer_typ);
		bausteine.push({
			slug: z.slug,
			nummer: z.nummer,
			name: z.name.trim(),
			kurz: z.kurzbeschreibung?.trim() ?? '',
			zugang: z.zugang,
			// Geschützte Inhalte gehören nicht in die öffentliche Datei
			beschreibung: offen ? (z.beschreibung ?? '') : null,
			material: offen ? (z.material ?? null) : null,
			quelle: z.quelle_url ?? null,
			schulstufe: z.schulstufe,
			zielgruppe: z.zielgruppe ?? [],
			stufen: stufen(z.zielgruppe ?? []),
			federfuehrend: z.federfuehrend ?? null,
			beteiligte: beteiligte(z.federfuehrend),
			handlungsfeldRoh: z.handlungsfeld ?? null,
			handlungsfelder: handlungsfelder(z.handlungsfeld),
			aufwand: z.aufwand ?? null,
			aufwandStufe: aufwandStufe[z.aufwand] ?? null,
			dauer: d.text,
			dauerKategorie: d.kategorie,
			bild,
			aktualisiert: z.updated_at?.slice(0, 10) ?? null,
		});
	}
	mkdirSync(dirname(ZIEL_JSON), { recursive: true });
	writeFileSync(ZIEL_JSON, JSON.stringify(bausteine, null, '\t') + '\n');
	console.log(`✓ src/data/bausteine.json (${bausteine.length} Bausteine, ${bilderNeu} Bilder neu geladen)`);
}

main().catch((e) => {
	console.error(e.message ?? e);
	process.exit(1);
});
