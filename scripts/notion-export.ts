/**
 * Notion-Export: „Schulweg NAVI / Seiten“ → src/content/docs/*.md
 *
 * Aufruf:  npm run notion-export
 * Benötigt NOTION_TOKEN in .env (Integration „schulwegplan-export“, nur Lesezugriff).
 *
 * - liest nur Seiten mit Publish = ja
 * - wandelt Notion-Blöcke in Markdown (Spalten → Fließtext, Callouts → :::note, Toggles → <details>)
 * - lädt Bilder und Dateien nach public/medien/<pfad>/ herunter (Notion-URLs laufen ab), Bilder als WebP
 * - Unterseiten innerhalb einer Seite (child_page) werden als eigene Unterseiten exportiert
 * - schreibt export-bericht.md mit allem, was nachgearbeitet werden muss
 *
 * Nach dem ersten Import ist Git die Quelle der Wahrheit. Das Script überschreibt
 * vorhandene Dateien – vor einem Nachimport Änderungen committen!
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ausgeschlossen, bereichJeKategorie, zuordnung, type Zuordnung } from './notion-zuordnung.ts';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const INHALT = join(WURZEL, 'src/content/docs');
const MEDIEN = join(WURZEL, 'public/medien');
const ARCHIV = join(WURZEL, 'scripts/notion-archiv');
const DATENBANK = '2c371820f8618136a8b0cf08cf6ec9a9';
const NOTION_VERSION = '2022-06-28';

// ---------------------------------------------------------------- Token

function leseToken(): string {
	if (process.env.NOTION_TOKEN) return process.env.NOTION_TOKEN;
	const env = join(WURZEL, '.env');
	if (existsSync(env)) {
		const m = readFileSync(env, 'utf8').match(/^NOTION_TOKEN=(\S+)\s*$/m);
		if (m) return m[1];
	}
	console.error('NOTION_TOKEN fehlt (in .env eintragen, z. B. mit: zsh scripts/token-eintragen.sh)');
	process.exit(1);
}
const TOKEN = leseToken();

// ---------------------------------------------------------------- Notion-API

const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(pfad: string, body?: unknown): Promise<any> {
	for (let versuch = 0; versuch < 6; versuch++) {
		const res = await fetch(`https://api.notion.com/v1/${pfad}`, {
			method: body ? 'POST' : 'GET',
			headers: {
				Authorization: `Bearer ${TOKEN}`,
				'Notion-Version': NOTION_VERSION,
				'Content-Type': 'application/json',
			},
			body: body ? JSON.stringify(body) : undefined,
		});
		if (res.status === 429 || res.status >= 500) {
			const s = Number(res.headers.get('retry-after') ?? 1 + versuch);
			await warte(s * 1000);
			continue;
		}
		const json = await res.json();
		if (!res.ok) throw new Error(`Notion ${res.status} bei ${pfad}: ${json.message}`);
		return json;
	}
	throw new Error(`Notion antwortet nicht: ${pfad}`);
}

async function alleKinder(blockId: string): Promise<any[]> {
	const ergebnis: any[] = [];
	let cursor: string | undefined;
	do {
		const q = await api(`blocks/${blockId}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ''}`);
		ergebnis.push(...q.results);
		cursor = q.has_more ? q.next_cursor : undefined;
	} while (cursor);
	// Kinder rekursiv nachladen (außer Unterseiten – die werden eigenständig exportiert)
	for (const b of ergebnis) {
		if (b.has_children && b.type !== 'child_page' && b.type !== 'child_database') {
			b._kinder = await alleKinder(b.id);
		}
	}
	return ergebnis;
}

// ---------------------------------------------------------------- Hilfsfunktionen

const ohneBindestriche = (id: string) => id.replace(/-/g, '');

export function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.replace(/&/g, ' und ')
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.replace(/^.{61,}$/, (lang) => lang.slice(0, 61).replace(/-[^-]*$/, '')); // höchstens 60 Zeichen, an Wortgrenze gekürzt
}

/** IDs aller Seiten aus der Datenbank (ohne Bindestriche). */
const datenbankIds = new Set<string>();
/** Datenbank-Seiten nach Titel – erkennt Unterseiten, die nur Kopien sind. */
const dbIdJeTitel = new Map<string, string>();
const titelSchluessel = (t: string) => slugify(ohneEmoji(t));

/** Emojis am Anfang eines Titels entfernen („📋 Praxisleitfaden“ → „Praxisleitfaden“). */
const ohneEmoji = (t: string) => t.replace(/^[\p{Extended_Pictographic}️‍\s]+/u, '').trim();

const klartext = (rt: any[] = []) => rt.map((t) => t.plain_text).join('');

const yaml = (v: unknown) => JSON.stringify(v);

/** URL einer Seite aus ihrem Slug (`grundlagen/index` → `/grundlagen/`). */
const urlAusSlug = (slug: string) => '/' + slug.replace(/(^|\/)index$/, '').replace(/\/?$/, '/').replace(/^\/+/, '');

// ---------------------------------------------------------------- Bericht

const bericht = {
	seiten: [] as { titel: string; alt: string; neu: string; meta: boolean }[],
	ohneMeta: [] as string[],
	doppelt: [] as { seite: string; text: string }[],
	unbekannt: new Map<string, Set<string>>(),
	offeneLinks: [] as { seite: string; ziel: string }[],
	ohneAlt: [] as { seite: string; datei: string }[],
	externeBilder: [] as { seite: string; url: string }[],
	fehler: [] as string[],
	unterseiten: [] as { eltern: string; titel: string; neu: string }[],
	notionKopien: [] as string[],
	tabellen: [] as string[],
	ausgeschlossen: [] as string[],
	wiederholungEntfernt: [] as string[],
	ohneZuordnung: [] as string[],
};
const merkeUnbekannt = (typ: string, seite: string) => {
	if (!bericht.unbekannt.has(typ)) bericht.unbekannt.set(typ, new Set());
	bericht.unbekannt.get(typ)!.add(seite);
};

// ---------------------------------------------------------------- Medien

async function ladeMedium(url: string, zielOrdner: string, nr: number, alsBild: boolean): Promise<string> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Download ${res.status}`);
	const daten = Buffer.from(await res.arrayBuffer());
	const original = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? 'datei');
	const endung = extname(original).toLowerCase();
	const basis = slugify(original.slice(0, original.length - endung.length)) || 'datei';
	mkdirSync(join(MEDIEN, zielOrdner), { recursive: true });

	if (alsBild && !['.svg', '.gif'].includes(endung)) {
		const name = `${String(nr).padStart(2, '0')}-${basis}.webp`;
		await sharp(daten).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(MEDIEN, zielOrdner, name));
		return `/medien/${zielOrdner}/${name}`;
	}
	const name = `${String(nr).padStart(2, '0')}-${basis}${endung}`;
	writeFileSync(join(MEDIEN, zielOrdner, name), daten);
	return `/medien/${zielOrdner}/${name}`;
}

// ---------------------------------------------------------------- Markdown-Umwandlung

interface Kontext {
	seite: string; // Titel, für den Bericht
	medienOrdner: string;
	medienNr: number;
	linkJeId: Map<string, string>;
	unterseiten: { id: string; titel: string }[];
}

function linkZiel(href: string, ctx: Kontext): string {
	const id = href.match(/([0-9a-f]{32})(?:[?#].*)?$/i)?.[1] ?? href.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)?.[1];
	const istNotion = href.startsWith('/') || /notion\.(so|site)|notion\.com/.test(href);
	if (id && istNotion) {
		const ziel = ctx.linkJeId.get(ohneBindestriche(id).toLowerCase());
		if (ziel) return ziel;
		bericht.offeneLinks.push({ seite: ctx.seite, ziel: href });
	}
	return href;
}

function rich(rt: any[] = [], ctx: Kontext): string {
	return rt
		.map((t) => {
			let s: string = t.plain_text;
			if (!s) return '';
			if (t.type === 'mention' && t.mention?.type === 'page') {
				const ziel = ctx.linkJeId.get(ohneBindestriche(t.mention.page.id));
				if (ziel) return `[${s}](${ziel})`;
				bericht.offeneLinks.push({ seite: ctx.seite, ziel: `Erwähnung: ${s}` });
				return s;
			}
			if (t.type === 'equation') return `\`${s}\``;
			const a = t.annotations ?? {};
			// Leerzeichen außerhalb der Formatierung halten (Markdown verlangt das)
			const [, vor, kern, nach] = s.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
			s = kern;
			if (!s) return vor + nach;
			if (a.code) s = '`' + s + '`';
			if (a.bold) s = `**${s}**`;
			if (a.italic) s = `_${s}_`;
			if (a.strikethrough) s = `~~${s}~~`;
			if (t.href) s = `[${s}](${linkZiel(t.href, ctx)})`;
			return vor + s + nach;
		})
		.join('');
}

const einruecken = (text: string, prefix: string) =>
	text
		.split('\n')
		.map((z) => (z ? prefix + z : z))
		.join('\n');

async function bloecke(liste: any[], ctx: Kontext, tiefe = 0): Promise<string> {
	const teile: string[] = [];
	let nummer = 0;
	for (const b of liste) {
		nummer = b.type === 'numbered_list_item' ? nummer + 1 : 0;
		const md = await block(b, ctx, nummer, tiefe);
		if (md === null) continue;
		const istListe = ['bulleted_list_item', 'numbered_list_item', 'to_do'].includes(b.type);
		teile.push(md + (istListe ? '\n' : '\n\n'));
	}
	// Listen ohne Leerzeile zusammenhalten, danach eine Leerzeile
	return teile.join('').replace(/\n{3,}/g, '\n\n');
}

async function kinder(b: any, ctx: Kontext, tiefe: number) {
	return b._kinder ? (await bloecke(b._kinder, ctx, tiefe + 1)).trim() : '';
}

async function block(b: any, ctx: Kontext, nummer: number, tiefe: number): Promise<string | null> {
	const d = b[b.type] ?? {};
	switch (b.type) {
		case 'paragraph': {
			const text = rich(d.rich_text, ctx);
			const k = await kinder(b, ctx, tiefe);
			return [text, k].filter(Boolean).join('\n\n') || null;
		}
		case 'heading_1':
		case 'heading_2':
		case 'heading_3': {
			// Seitentitel ist H1 → Überschriften eine Ebene tiefer
			const ebene = Math.min(Number(b.type.at(-1)) + 1, 4);
			const kopf = '#'.repeat(ebene) + ' ' + rich(d.rich_text, ctx);
			const k = await kinder(b, ctx, tiefe);
			return k ? `${kopf}\n\n${k}` : kopf;
		}
		case 'bulleted_list_item':
		case 'numbered_list_item':
		case 'to_do': {
			const marke = b.type === 'numbered_list_item' ? `${nummer}.` : b.type === 'to_do' ? `- [${d.checked ? 'x' : ' '}]` : '-';
			const k = await kinder(b, ctx, tiefe);
			const zeile = `${marke} ${rich(d.rich_text, ctx)}`;
			return k ? `${zeile}\n${einruecken(k, ' '.repeat(marke.length + 1))}` : zeile;
		}
		case 'quote': {
			const k = await kinder(b, ctx, tiefe);
			return einruecken([rich(d.rich_text, ctx), k].filter(Boolean).join('\n\n'), '> ').replace(/^$/gm, '>');
		}
		case 'callout': {
			const emoji = d.icon?.emoji ?? '';
			const art = /💡|✅|👉|✨|🎯/.test(emoji) ? 'tip' : /⚠️|❗|❕|🚧/.test(emoji) ? 'caution' : /❌|🚫|⛔/.test(emoji) ? 'danger' : 'note';
			const k = await kinder(b, ctx, tiefe);
			const inhalt = [rich(d.rich_text, ctx), k].filter(Boolean).join('\n\n');
			return `:::${art}\n${inhalt}\n:::`;
		}
		case 'toggle': {
			const k = await kinder(b, ctx, tiefe);
			return `<details>\n<summary>${rich(d.rich_text, ctx)}</summary>\n\n${k}\n\n</details>`;
		}
		case 'code':
			return '```' + (d.language === 'plain text' ? '' : d.language) + '\n' + klartext(d.rich_text) + '\n```';
		case 'divider':
			return '---';
		case 'equation':
			return '```\n' + d.expression + '\n```';
		case 'column_list':
		case 'column':
		case 'synced_block':
			return (await kinder(b, ctx, tiefe - 1)) || null;
		case 'table': {
			const zeilen = (b._kinder ?? []).map((r: any) => r.table_row.cells.map((c: any[]) => rich(c, ctx).replace(/\|/g, '\\|').replace(/\n/g, '<br>')));
			if (!zeilen.length) return null;
			const kopf = d.has_column_header ? zeilen.shift() : zeilen[0].map(() => ' ');
			return [`| ${kopf.join(' | ')} |`, `| ${kopf.map(() => '---').join(' | ')} |`, ...zeilen.map((z: string[]) => `| ${z.join(' | ')} |`)].join('\n');
		}
		case 'image': {
			const alt = klartext(d.caption).replace(/[\[\]]/g, '');
			let src = d.type === 'external' ? d.external.url : d.file.url;
			if (d.type === 'file') {
				try {
					src = await ladeMedium(src, ctx.medienOrdner, ++ctx.medienNr, true);
				} catch (e) {
					bericht.fehler.push(`${ctx.seite}: Bild nicht geladen (${(e as Error).message})`);
				}
			} else {
				bericht.externeBilder.push({ seite: ctx.seite, url: src });
			}
			if (!alt) bericht.ohneAlt.push({ seite: ctx.seite, datei: src });
			return `![${alt}](${src})`;
		}
		case 'file':
		case 'pdf':
		case 'audio': {
			const name = d.name || klartext(d.caption) || 'Datei herunterladen';
			let src = d.type === 'external' ? d.external.url : d.file.url;
			if (d.type === 'file') {
				try {
					src = await ladeMedium(src, ctx.medienOrdner, ++ctx.medienNr, false);
				} catch (e) {
					bericht.fehler.push(`${ctx.seite}: Datei nicht geladen (${(e as Error).message})`);
				}
			}
			return `[📄 ${name}](${src})`;
		}
		case 'video': {
			const url = d.type === 'external' ? d.external.url : d.file.url;
			if (d.type === 'file') merkeUnbekannt('video (hochgeladen)', ctx.seite);
			return `[▶ Video ansehen${klartext(d.caption) ? `: ${klartext(d.caption)}` : ''}](${url})`;
		}
		case 'bookmark':
		case 'embed':
		case 'link_preview': {
			const url = d.url;
			const text = klartext(d.caption) || url;
			return `[${text}](${linkZiel(url, ctx)})`;
		}
		case 'link_to_page': {
			const id = ohneBindestriche(d.page_id ?? d.database_id ?? '');
			const ziel = ctx.linkJeId.get(id);
			if (!ziel) {
				bericht.offeneLinks.push({ seite: ctx.seite, ziel: `Verweis auf Seite ${id}` });
				return null;
			}
			return `→ [${ctx.linkJeId.get(id + ':titel') ?? 'Weiterlesen'}](${ziel})`;
		}
		case 'child_page': {
			const titel = ohneEmoji(d.title);
			ctx.unterseiten.push({ id: ohneBindestriche(b.id), titel });
			return `__UNTERSEITE__${ohneBindestriche(b.id)}__`;
		}
		case 'child_database':
			return await eingebetteteDatenbank(b.id, d.title, ctx);
		case 'table_of_contents':
		case 'breadcrumb':
			return null; // Starlight erzeugt Inhaltsverzeichnis und Brotkrümel selbst
		default:
			merkeUnbekannt(b.type, ctx.seite);
			return null;
	}
}

/** Wert einer Datenbank-Eigenschaft als kurzer Text für eine Tabellenzelle. */
function zellwert(p: any, ctx: Kontext): string {
	switch (p?.type) {
		case 'title':
		case 'rich_text':
			return rich(p[p.type], ctx);
		case 'select':
		case 'status':
			return p[p.type]?.name ?? '';
		case 'multi_select':
			return p.multi_select.map((o: any) => o.name).join(', ');
		case 'number':
			return p.number == null ? '' : String(p.number).replace('.', ',');
		case 'checkbox':
			return p.checkbox ? '✓' : '';
		case 'url':
			return p.url ? `[Link](${p.url})` : '';
		case 'email':
			return p.email ?? '';
		case 'date':
			return p.date?.start ? new Date(p.date.start).toLocaleDateString('de-DE') : '';
		case 'formula':
			return String(p.formula?.[p.formula?.type] ?? '');
		case 'relation':
		case 'people':
		case 'files':
		case 'rollup':
			return ''; // bewusst ausgelassen
		default:
			return '';
	}
}

/**
 * Eingebettete Notion-Datenbank → Markdown-Tabelle.
 * Zeilen mit eigenem Seiteninhalt werden als Unterseiten exportiert und verlinkt.
 */
async function eingebetteteDatenbank(id: string, titel: string, ctx: Kontext): Promise<string> {
	let meta: any;
	const zeilen: any[] = [];
	try {
		meta = await api(`databases/${id}`);
		let cursor: string | undefined;
		do {
			const q = await api(`databases/${id}/query`, { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) });
			zeilen.push(...q.results);
			cursor = q.has_more ? q.next_cursor : undefined;
		} while (cursor);
	} catch (e) {
		bericht.fehler.push(`${ctx.seite}: eingebettete Datenbank „${titel}“ nicht lesbar (${(e as Error).message})`);
		return `:::note\nHier war in Notion die Datenbank „${titel.trim()}“ eingebettet.\n:::`;
	}
	// Notion liefert Zeilen ohne feste Reihenfolge → nach Erstellung sortieren (entspricht meist der Ansicht)
	zeilen.sort((x, y) => x.created_time.localeCompare(y.created_time));

	const props = Object.entries<any>(meta.properties);
	// „status“ ist in Notion meist interner Arbeitsstand („Nicht begonnen“) – gehört nicht auf die Website
	const auslassen = new Set(['relation', 'people', 'files', 'rollup', 'created_by', 'last_edited_by', 'created_time', 'last_edited_time', 'button', 'unique_id', 'status']);
	const spalten = [
		...props.filter(([, p]) => p.type === 'title'),
		...props.filter(([, p]) => p.type !== 'title' && !auslassen.has(p.type)),
	].filter(([name]) => zeilen.some((z) => zellwert(z.properties[name], ctx).trim()));
	if (!zeilen.length || !spalten.length) return '';

	const zelle = (s: string) => s.replace(/\|/g, '\\|').replace(/\n+/g, '<br>');
	const kopf = `| ${spalten.map(([n]) => zelle(n.trim())).join(' | ')} |`;
	const trenner = `| ${spalten.map(() => '---').join(' | ')} |`;
	const reihen: string[] = [];
	for (const z of zeilen) {
		let mitInhalt = false;
		try {
			mitInhalt = (await api(`blocks/${z.id}/children?page_size=1`)).results.length > 0;
		} catch {
			/* ohne Inhalt behandeln */
		}
		const zid = ohneBindestriche(z.id);
		const werte = spalten.map(([name, p], i) => {
			const w = zellwert(z.properties[name], ctx);
			if (i === 0 && p.type === 'title' && mitInhalt) {
				const t = ohneEmoji(klartext(z.properties[name].title)) || 'Ohne Titel';
				ctx.unterseiten.push({ id: zid, titel: t });
				return `[${zelle(t)}](__LINK__${zid}__)`;
			}
			return zelle(w);
		});
		reihen.push(`| ${werte.join(' | ')} |`);
	}
	bericht.tabellen.push(`${ctx.seite}: „${titel.trim()}“ (${zeilen.length} Zeilen)`);
	return `#### ${titel.trim()}\n\n${[kopf, trenner, ...reihen].join('\n')}`;
}

/**
 * Notion-Spaltenlayouts erzeugen manchmal eine komplette Wiederholung am Seitenende.
 * Endet die Seite mit mindestens 3 Absätzen, die weiter oben schon genauso stehen, wird das Ende entfernt.
 */
function entferneWiederholtesEnde(md: string, seite: string): string {
	const p = md.split(/\n{2,}/);
	const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
	for (let k = Math.floor(p.length / 2); k >= 3; k--) {
		const ende = p.slice(-k).map(norm).join('\n');
		for (let i = 0; i + k <= p.length - k; i++) {
			if (p.slice(i, i + k).map(norm).join('\n') === ende) {
				bericht.wiederholungEntfernt.push(`${seite}: ${k} wiederholte Absätze am Seitenende entfernt`);
				return p.slice(0, -k).join('\n\n');
			}
		}
	}
	return md;
}

/** Beginnt der Text erst mit H3 oder tiefer, rücken alle Überschriften hoch, damit auf den Seitentitel (H1) eine H2 folgt. */
function ordneUeberschriften(md: string): string {
	const ebenen = [...md.matchAll(/^(#{2,6}) /gm)].map((m) => m[1].length);
	if (!ebenen.length) return md;
	const verschiebung = Math.min(...ebenen) - 2;
	if (verschiebung <= 0) return md;
	return md.replace(/^(#{3,6}) /gm, (_, h: string) => '#'.repeat(h.length - verschiebung) + ' ');
}

function findeDoppelte(md: string, seite: string) {
	const gesehen = new Map<string, number>();
	for (const absatz of md.split(/\n{2,}/)) {
		const norm = absatz.replace(/\s+/g, ' ').trim();
		if (norm.length < 60 || norm.startsWith('#') || norm.startsWith('|')) continue;
		gesehen.set(norm, (gesehen.get(norm) ?? 0) + 1);
	}
	for (const [text, n] of gesehen) if (n > 1) bericht.doppelt.push({ seite, text: text.slice(0, 120) + (text.length > 120 ? '…' : '') });
}

// ---------------------------------------------------------------- Seite schreiben

interface Auftrag {
	id: string;
	titel: string;
	slug: string;
	reihenfolge: number;
	label?: string;
	beschreibung: string;
	tags: string[];
	alterPfad?: string;
	parentSlug?: string;
	aktualisiert: string;
	archiv?: boolean;
}

function dateiPfad(slug: string, archiv?: boolean) {
	return archiv ? join(ARCHIV, `${slug}.md`) : join(INHALT, `${slug}.md`);
}

async function exportiereSeite(a: Auftrag, linkJeId: Map<string, string>, warteschlange: Auftrag[]) {
	const ctx: Kontext = {
		seite: a.titel,
		medienOrdner: a.slug.replace(/\/index$/, ''),
		medienNr: 0,
		linkJeId,
		unterseiten: [],
	};
	const roh = await alleKinder(a.id);
	let md = (await bloecke(roh, ctx)).trim();

	// Unterseiten, die selbst in der Datenbank stehen, werden nur verlinkt (sonst doppelt)
	const neueUnterseiten = ctx.unterseiten.filter((u) => {
		if (ausgeschlossen.some((x) => titelSchluessel(u.titel).startsWith(slugify(x)))) {
			bericht.ausgeschlossen.push(`„${u.titel}“ (in „${a.titel}“)`);
			md = md.replace(`__UNTERSEITE__${u.id}__`, '').replace(new RegExp(`\\[([^\\]]*)\\]\\(__LINK__${u.id}__\\)`, 'g'), '$1');
			return false;
		}
		const kopieVon = dbIdJeTitel.get(titelSchluessel(u.titel));
		if (!datenbankIds.has(u.id) && !kopieVon) return true;
		let zielId = u.id;
		if (!datenbankIds.has(u.id) && kopieVon) {
			bericht.notionKopien.push(`„${u.titel}“ (Unterseite in „${a.titel}“) ist eine Kopie der Datenbank-Seite → nur verlinkt`);
			zielId = kopieVon;
		}
		const url = linkJeId.get(zielId);
		md = md.replace(`__UNTERSEITE__${u.id}__`, url ? `→ [${u.titel}](${url})` : '');
		md = md.replaceAll(`__LINK__${u.id}__`, url ?? '#');
		return false;
	});

	// Übrige Unterseiten (child_page) als eigene Seiten unterhalb dieser Seite einplanen
	let slug = a.slug;
	if (neueUnterseiten.length && !slug.endsWith('/index') && !a.archiv) slug = `${slug}/index`;
	const basis = slug.replace(/\/index$/, '');
	neueUnterseiten.forEach((u, i) => {
		const uSlug = `${basis}/${slugify(u.titel)}`;
		const url = urlAusSlug(uSlug);
		linkJeId.set(u.id, url);
		md = md.replace(`__UNTERSEITE__${u.id}__`, `→ [${u.titel}](${url})`);
		md = md.replaceAll(`__LINK__${u.id}__`, url);
		bericht.unterseiten.push({ eltern: a.titel, titel: u.titel, neu: url });
		warteschlange.push({
			id: u.id,
			titel: u.titel,
			slug: uSlug,
			reihenfolge: (i + 1) * 10,
			beschreibung: '',
			tags: a.tags,
			parentSlug: basis,
			aktualisiert: a.aktualisiert,
		});
	});

	md = entferneWiederholtesEnde(md, a.titel);
	md = ordneUeberschriften(md);
	findeDoppelte(md, a.titel);
	if (!a.beschreibung && !a.archiv) bericht.ohneMeta.push(`${a.titel} (${urlAusSlug(slug)})`);

	const teile = slug.split('/');
	const bereich = ['grundlagen', 'kommunen', 'schulen', 'eltern'].includes(teile[0]) ? teile[0] : 'start';

	const fm = [
		'---',
		`title: ${yaml(a.titel)}`,
		`description: ${yaml(a.beschreibung)}`,
		`bereich: ${bereich}`,
		`reihenfolge: ${a.reihenfolge}`,
		a.parentSlug ? `parent: ${yaml(a.parentSlug)}` : null,
		'zugang: offen',
		`tags: ${yaml(a.tags)}`,
		`aktualisiert: ${a.aktualisiert.slice(0, 10)}`,
		a.label ? `sidebar:\n  label: ${yaml(a.label)}` : null,
		'quelle:',
		`  notionId: ${yaml(a.id)}`,
		a.alterPfad ? `  alterPfad: ${yaml(a.alterPfad)}` : null,
		'---',
	]
		.filter((z) => z !== null)
		.join('\n');

	// Kollision Datei ↔ Ordner-Index vermeiden (z. B. kommunen/kommunikation.md vs. kommunen/kommunikation/index.md)
	const ziel = dateiPfad(slug, a.archiv);
	const gegenstueck = slug.endsWith('/index') ? dateiPfad(basis, a.archiv) : dateiPfad(`${slug}/index`, a.archiv);
	if (existsSync(gegenstueck)) rmSync(gegenstueck);

	mkdirSync(dirname(ziel), { recursive: true });
	writeFileSync(ziel, `${fm}\n\n${md}\n`);
	if (!a.archiv) bericht.seiten.push({ titel: a.titel, alt: a.alterPfad ?? '–', neu: urlAusSlug(slug), meta: !!a.beschreibung });
	console.log(`✓ ${urlAusSlug(slug).padEnd(60)} ${a.titel}`);
}

// ---------------------------------------------------------------- Ablauf

async function main() {
	// Seit dem Erstimport ist Git die Quelle: Ohne ausdrückliche Bestätigung nichts überschreiben.
	if (!process.argv.includes('--ueberschreiben')) {
		console.error(
			'Achtung: Der Export überschreibt alle aus Notion stammenden Seiten in src/content/docs/ –\n' +
				'auch Korrekturen, die seitdem im Git-Repo gemacht wurden (z. B. aus pruefbericht-inhalte.md).\n' +
				'Nur einzelne Seiten nachholen? Besser gezielt per Hand übernehmen.\n' +
				'Wirklich alles neu importieren:  npm run notion-export -- --ueberschreiben',
		);
		process.exit(1);
	}
	console.log('Lese Datenbank „Seiten“ …');
	const seiten: any[] = [];
	let cursor: string | undefined;
	do {
		const q = await api(`databases/${DATENBANK}/query`, {
			page_size: 100,
			filter: { property: 'Publish', checkbox: { equals: true } },
			...(cursor ? { start_cursor: cursor } : {}),
		});
		seiten.push(...q.results);
		cursor = q.has_more ? q.next_cursor : undefined;
	} while (cursor);
	console.log(`${seiten.length} veröffentlichte Seiten gefunden.\n`);

	const linkJeId = new Map<string, string>();
	const slugJeId = new Map<string, string>();
	const auftraege: Auftrag[] = [];

	for (const p of seiten) {
		const pr = p.properties;
		const titel = ohneEmoji(klartext(pr.Title.title));
		const pfad = klartext(pr.Path?.rich_text).trim();
		const z: Zuordnung | undefined = zuordnung[pfad] ?? zuordnung[klartext(pr.Title.title).trim()];
		const id = ohneBindestriche(p.id);
		datenbankIds.add(id);
		dbIdJeTitel.set(titelSchluessel(titel), id);
		let slug: string, reihenfolge: number;
		if (z) {
			slug = z.slug;
			reihenfolge = z.reihenfolge;
		} else {
			const kat = bereichJeKategorie[pr.Category?.select?.name ?? ''] ?? 'start';
			slug = `${kat === 'start' ? '' : kat + '/'}${slugify(titel)}`;
			reihenfolge = pr.Number?.number ?? 100;
			bericht.ohneZuordnung.push(`${titel} (Path „${pfad}“) → ${urlAusSlug(slug)}`);
		}
		slugJeId.set(id, slug.replace(/\/index$/, ''));
		if (!z?.ziel) {
			linkJeId.set(id, urlAusSlug(slug));
			linkJeId.set(id + ':titel', titel);
		}
		auftraege.push({
			id,
			titel,
			slug,
			reihenfolge,
			label: z?.label,
			beschreibung: klartext(pr['Meta Description']?.rich_text).trim(),
			tags: (pr.Tags?.multi_select ?? []).map((t: any) => t.name),
			alterPfad: pfad || undefined,
			aktualisiert: p.last_edited_time,
			archiv: z?.ziel === 'archiv',
			_parentId: pr['Parent item']?.relation?.[0]?.id,
		} as Auftrag & { _parentId?: string });
	}
	for (const a of auftraege as (Auftrag & { _parentId?: string })[]) {
		if (a._parentId) a.parentSlug = slugJeId.get(ohneBindestriche(a._parentId));
	}

	const warteschlange = [...auftraege];
	while (warteschlange.length) {
		const a = warteschlange.shift()!;
		try {
			await exportiereSeite(a, linkJeId, warteschlange);
		} catch (e) {
			bericht.fehler.push(`${a.titel}: ${(e as Error).message}`);
			console.error(`✗ ${a.titel}: ${(e as Error).message}`);
		}
	}

	schreibeBericht();
	console.log('\nFertig. Bericht: export-bericht.md');
}

function schreibeBericht() {
	const z: string[] = [];
	const heute = new Date().toLocaleString('de-DE');
	z.push(`# Export-Bericht Notion → Git`, '', `Stand: ${heute}`, '');
	z.push(`## Übersicht (${bericht.seiten.length} Seiten)`, '', '| Titel | alter Notion-Pfad | neue URL | Meta-Description |', '|---|---|---|---|');
	for (const s of [...bericht.seiten].sort((a, b) => a.neu.localeCompare(b.neu))) z.push(`| ${s.titel} | \`${s.alt}\` | \`${s.neu}\` | ${s.meta ? '✓' : '–'} |`);

	const abschnitt = (titel: string, eintraege: string[], leer = 'Keine.') => {
		z.push('', `## ${titel}`, '');
		z.push(...(eintraege.length ? eintraege.map((e) => `- ${e}`) : [leer]));
	};
	abschnitt(`Fehlende Meta-Descriptions (${bericht.ohneMeta.length})`, bericht.ohneMeta);
	abschnitt('Eingebettete Datenbanken (als Tabelle übernommen)', bericht.tabellen);
	abschnitt('Bewusst nicht übernommen (unveröffentlicht)', bericht.ausgeschlossen);
	abschnitt('Doppelte Seiten in Notion (Kopie als Unterseite, bitte in Notion aufräumen)', bericht.notionKopien);
	abschnitt('Unterseiten innerhalb von Seiten (zusätzlich exportiert)', bericht.unterseiten.map((u) => `${u.titel} (in „${u.eltern}“) → \`${u.neu}\``));
	abschnitt('Automatisch entfernte Wiederholungen', bericht.wiederholungEntfernt);
	abschnitt('Doppelte Absätze (bitte prüfen und einen entfernen)', bericht.doppelt.map((d) => `**${d.seite}:** „${d.text}“`));
	abschnitt('Nicht auflösbare Notion-Links', bericht.offeneLinks.map((l) => `**${l.seite}:** ${l.ziel}`));
	abschnitt('Bilder ohne Alt-Text (Bildunterschrift in Notion fehlt)', bericht.ohneAlt.map((b) => `**${b.seite}:** \`${b.datei}\``));
	abschnitt('Externe Bilder (nicht heruntergeladen)', bericht.externeBilder.map((b) => `**${b.seite}:** ${b.url}`));
	abschnitt('Nicht übernommene Blocktypen', [...bericht.unbekannt].map(([t, s]) => `\`${t}\` – ${[...s].join(', ')}`));
	abschnitt('Seiten ohne feste Zuordnung (automatischer Slug)', bericht.ohneZuordnung);
	abschnitt('Fehler', bericht.fehler);

	z.push('', '## Weiterleitungen (für Phase 6, .htaccess)', '', 'Alte Notion-Pfade. Die bullet.so-Pfade der Live-Seite weichen teils ab (Umlaute entfernt) und werden in Phase 6 ergänzt.', '', '```');
	for (const s of bericht.seiten) if (s.alt !== '–' && s.alt !== '/') z.push(`${s.alt.startsWith('/') ? s.alt : '/' + s.alt}  →  ${s.neu}`);
	z.push('```', '');
	writeFileSync(join(WURZEL, 'export-bericht.md'), z.join('\n'));
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
