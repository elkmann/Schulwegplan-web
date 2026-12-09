/**
 * Zerlegt die fertig gebaute Website (dist/) in Textabschnitte für den Testbot.
 *
 * Aufruf nach `npm run build`:  node bot/skripte/abschnitte.mjs [dist] [zieldatei]
 *
 * Bewusst aus dem fertigen HTML und nicht aus den Rohdaten: Der Bot kennt damit genau das,
 * was öffentlich auf der Website steht. Geschützte Inhalte (zugang basic/pro) stehen dort nicht.
 *
 * Ergebnis: { seiten: [{ adresse, titel, text }],
 *             bausteine: [{ adresse, titel, text }],
 *             abschnitte: [{ adresse, titel, pfad, text }],
 *             verzeichnis: 'Inhaltsverzeichnis der Abschnitte mit Nummern' }
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELEMENT_NODE, TEXT_NODE, parse } from 'ultrahtml';

// Zeichen je Abschnitt: kürzere werden mit dem Nachbarn zusammengelegt, längere geteilt
const ZIEL = 1500;
const MAX = 2400;
const MIN = 250;

const AUSLASSEN = new Set(['/404/', '/testbot/']);
const KATALOG = '/bausteine/'; // Filterseite: Der Bot soll sie verlinken können, ihre Karten stehen schon in den Baustein-Seiten
const QUERVERWEISE = new Set(['Hintergrund dazu', 'Passt gut dazu']);

const UEBERSPRINGEN = new Set(['script', 'style', 'svg', 'nav', 'footer', 'img', 'button', 'template', 'noscript', 'input', 'select', 'iframe']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'aside', 'figure', 'figcaption', 'blockquote', 'ul', 'ol', 'dl', 'details', 'summary', 'header', 'hgroup', 'form', 'fieldset', 'legend', 'label', 'pre', 'hr']);

const ENTITAETEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', shy: '' };
const entschluesseln = (t) =>
	t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (ganz, e) => {
		if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
		return ENTITAETEN[e.toLowerCase()] ?? ganz;
	});
const glaetten = (t) => entschluesseln(t).replace(/\u00AD/g, '').replace(/[\s\u00A0]+/g, ' ');

const klassen = (n) => (n.attributes?.class ?? '').split(/\s+/);
const weglassen = (n) =>
	UEBERSPRINGEN.has(n.name) ||
	'data-pagefind-ignore' in n.attributes ||
	'hidden' in n.attributes ||
	n.attributes['aria-hidden'] === 'true' ||
	klassen(n).some((k) => ['sl-anchor-link', 'sr-only', 'zurueck', 'kruemel'].includes(k));

/** Fließtext eines Knotens in einer Zeile (für Überschriften, Tabellenzellen, Begriffe). */
function zeile(n) {
	if (n.type === TEXT_NODE) return glaetten(n.value);
	if (n.type !== ELEMENT_NODE || weglassen(n)) return '';
	if (n.name === 'br') return ' ';
	const t = n.children.map(zeile).join('');
	return BLOCK.has(n.name) || n.name === 'li' || n.name === 'dt' || n.name === 'dd' ? ` ${t} ` : t;
}
const einzeilig = (n) => zeile(n).replace(/\s+/g, ' ').trim();

const kinder = (n, name) => n.children.filter((k) => k.type === ELEMENT_NODE && k.name === name);

/** Tabellen zeilenweise als „Spalte: Wert; Spalte: Wert“, damit jede Zeile für sich verständlich ist. */
function tabelle(n) {
	const zeilen = [];
	(function sammeln(k) {
		for (const c of k.children ?? []) if (c.type === ELEMENT_NODE) c.name === 'tr' ? zeilen.push(c) : sammeln(c);
	})(n);
	const zellen = zeilen.map((z) => z.children.filter((c) => c.type === ELEMENT_NODE && (c.name === 'td' || c.name === 'th')));
	const kopf = zellen[0]?.every((c) => c.name === 'th') ? zellen[0].map(einzeilig) : [];
	return zellen
		.slice(kopf.length ? 1 : 0)
		.map((z) => '- ' + z.map((c, i) => [kopf[i], einzeilig(c)]).filter(([, w]) => w).map(([k, w]) => (k ? `${k}: ${w}` : w)).join('; '))
		.filter((z) => z.length > 2);
}

/** Läuft durch den Inhalt und sammelt Zeilen und Überschriften der Reihe nach. */
function stuecke(wurzel) {
	const aus = [];
	let puffer = '';
	const leeren = () => {
		for (const z of puffer.split('\n')) {
			const t = z.replace(/\s+/g, ' ').replace(/\*\*/g, '').trim(); // einzelne Baustein-Texte enthalten lose Sternchen
			if (t && t !== '-') aus.push({ text: t });
		}
		puffer = '';
	};
	const gehen = (n, liste) => {
		if (n.type === TEXT_NODE) {
			puffer += glaetten(n.value);
			return;
		}
		if (n.type !== ELEMENT_NODE || weglassen(n)) return;
		if (/^h[1-6]$/.test(n.name)) {
			leeren();
			const t = einzeilig(n);
			if (t) aus.push({ ebene: Number(n.name[1]), titel: t, anker: n.attributes.id ?? null });
		} else if (n.name === 'br') {
			puffer += '\n';
		} else if (n.name === 'table') {
			leeren();
			for (const z of tabelle(n)) aus.push({ text: z });
		} else if (n.name === 'li') {
			leeren();
			puffer = liste?.nummer != null ? `${liste.nummer++}. ` : '- ';
			n.children.forEach((k) => gehen(k, null));
			leeren();
		} else if (n.name === 'ul' || n.name === 'ol') {
			leeren();
			const l = { nummer: n.name === 'ol' ? Number(n.attributes.start ?? 1) : null };
			n.children.forEach((k) => gehen(k, l));
		} else if (n.name === 'dt') {
			leeren();
			puffer = `${einzeilig(n)}: `;
		} else if (n.name === 'dd') {
			puffer += einzeilig(n);
			leeren();
		} else if (BLOCK.has(n.name)) {
			leeren();
			n.children.forEach((k) => gehen(k, liste));
			leeren();
		} else {
			n.children.forEach((k) => gehen(k, liste));
		}
	};
	wurzel.children.forEach((k) => gehen(k, null));
	leeren();
	return aus;
}

const laenge = (zeilen) => zeilen.reduce((s, z) => s + z.length + 1, 0);

/** Teilt zu lange Abschnitte an Zeilengrenzen, möglichst gleichmäßig. */
function teilen(a) {
	const gesamt = laenge(a.zeilen);
	if (gesamt <= MAX) return [a];
	const ziel = gesamt / Math.ceil(gesamt / ZIEL);
	const teile = [[]];
	for (const z of a.zeilen) {
		const t = teile.at(-1);
		if (t.length && laenge(t) + z.length / 2 > ziel) teile.push([z]);
		else t.push(z);
	}
	if (teile.length > 1 && laenge(teile.at(-1)) < MIN) teile.at(-2).push(...teile.pop());
	return teile.map((zeilen) => ({ ...a, zeilen }));
}

function abschnitteDerSeite(adresse, titel, inhalt) {
	// 1. Nach Überschriften mit Sprungmarke trennen (H2 und H3). Tiefere Ebenen bleiben als Zeile im Text.
	const roh = [{ h2: null, h3: null, anker: null, zeilen: [] }];
	for (const s of inhalt) {
		if (!s.titel) roh.at(-1).zeilen.push(s.text);
		else if (s.ebene <= 2 && s.anker) roh.push({ h2: s.titel, h3: null, anker: s.anker, zeilen: [] });
		else if (s.ebene === 3 && s.anker) roh.push({ h2: roh.at(-1).h2, h3: s.titel, anker: s.anker, zeilen: [] });
		else if (s.ebene > 1) roh.at(-1).zeilen.push(`${s.titel}:`);
	}
	// 2. Kurze Nachbarn unter derselben H2 zusammenlegen, damit Zusammenhänge erhalten bleiben
	const gepackt = [];
	for (const a of roh) {
		if (!a.zeilen.length && !a.h3) {
			if (a.h2) gepackt.push(a);
			continue;
		}
		const vor = gepackt.at(-1);
		const summe = vor ? laenge(vor.zeilen) + laenge(a.zeilen) : Infinity;
		const gleicheH2 = vor?.h2 === a.h2 && summe <= ZIEL;
		const kurzeEinleitung = vor && !vor.h2 && laenge(vor.zeilen) < MIN && summe <= ZIEL;
		const kurzesStueck = vor?.zeilen.length && laenge(a.zeilen) < MIN && summe <= MAX;
		if (gleicheH2) vor.zeilen.push(...(a.h3 ? [`${a.h3}:`] : []), ...a.zeilen);
		else if (kurzeEinleitung || kurzesStueck) vor.zeilen.push(`${a.h3 ?? a.h2}:`, ...a.zeilen);
		else gepackt.push({ ...a, zeilen: [...a.zeilen] });
	}
	// 3. Zu lange Abschnitte teilen
	return gepackt
		.filter((a) => a.zeilen.length)
		.flatMap(teilen)
		.map((a) => ({
			adresse: adresse + (a.anker ? `#${a.anker}` : ''),
			titel,
			pfad: [a.h2, a.h3].filter(Boolean).join(' › '),
			text: a.zeilen.join('\n'),
		}));
}

// Inhaltsverzeichnis: so viel Textanfang und so viele Stichwörter je Abschnitt
const ANFANG = 150;
const STICHWOERTER = 9;

/**
 * Inhaltsverzeichnis aller Abschnitte, nach Seiten gruppiert. Daraus wählt ein kleines Modell aus, was zu einer Frage passt
 * (src/Auswahl.php). Die Nummer vor jeder Zeile ist die Position in der Liste der Abschnitte.
 */
function verzeichnis(abschnitte) {
	// Stichwörter sind Hauptwörter, die hier oft und in den anderen Abschnitten selten vorkommen.
	// Was anderswo kleingeschrieben steht, war nur ein Satzanfang („Wenn“, „Deshalb“).
	const texte = abschnitte.map((a) => a.text.replace(/https?:\S+/g, ' '));
	const klein = new Set(texte.flatMap((t) => t.match(/(?<![\p{L}\p{M}])\p{Ll}[\p{L}\p{M}]{3,}/gu) ?? []));
	const woerter = texte.map((t) => (t.match(/(?<![\p{L}\p{M}])\p{Lu}[\p{L}\p{M}]{3,}/gu) ?? []).filter((w) => !klein.has(w.toLowerCase())));
	const verbreitung = new Map();
	for (const w of woerter) for (const x of new Set(w)) verbreitung.set(x, (verbreitung.get(x) ?? 0) + 1);

	let seite = '';
	return abschnitte
		.map((a, nr) => {
			const zeile = a.text.replace(/\s+/g, ' ');
			const anfang = zeile.length > ANFANG ? `${zeile.slice(0, zeile.lastIndexOf(' ', ANFANG))} …` : zeile;
			const anzahl = new Map();
			for (const x of woerter[nr]) anzahl.set(x, (anzahl.get(x) ?? 0) + 1);
			const bekannt = `${a.titel} ${a.pfad} ${anfang}`.toLowerCase();
			const stichwoerter = [];
			for (const [x] of [...anzahl].sort(([x, n], [y, m]) => m * Math.log(abschnitte.length / verbreitung.get(y)) - n * Math.log(abschnitte.length / verbreitung.get(x)))) {
				const stamm = x.toLowerCase().slice(0, Math.max(4, x.length - 2)); // „Schulen“ neben „Schule“ bringt nichts
				if (bekannt.includes(stamm) || stichwoerter.some((s) => s.toLowerCase().includes(stamm))) continue;
				if (stichwoerter.push(x) === STICHWOERTER) break;
			}
			const kopf = a.titel === seite ? '' : `\n# ${a.adresse.startsWith(KATALOG) ? 'Baustein' : 'Seite'}: ${a.titel}\n`;
			seite = a.titel;
			return `${kopf}${nr}${a.pfad ? ` ${a.pfad}` : ''}: ${anfang}${stichwoerter.length ? ` [${stichwoerter.join(', ')}]` : ''}`;
		})
		.join('\n')
		.trim();
}

function finden(n, bedingung) {
	if (n.type === ELEMENT_NODE && bedingung(n)) return n;
	for (const k of n.children ?? []) {
		const f = finden(k, bedingung);
		if (f) return f;
	}
	return null;
}

async function seitenDateien(ordner) {
	const alle = await readdir(ordner, { recursive: true });
	return alle.filter((d) => path.basename(d) === 'index.html').sort();
}

export async function abschnitteAus(dist) {
	const seiten = [];
	const bausteine = [];
	const abschnitte = [];
	for (const datei of await seitenDateien(dist)) {
		const ordner = path.dirname(datei).split(path.sep).join('/');
		const adresse = ordner === '.' ? '/' : `/${ordner}/`;
		if (AUSLASSEN.has(adresse)) continue;
		const baum = parse(await readFile(path.join(dist, datei), 'utf8'));
		const haupt = finden(baum, (n) => n.name === 'main');
		const h1 = haupt && finden(haupt, (n) => n.name === 'h1');
		if (!h1) continue; // Weiterleitungsseiten haben keinen Inhalt
		const titel = einzeilig(h1);
		const beschreibung = entschluesseln(finden(baum, (n) => n.name === 'meta' && n.attributes.name === 'description')?.attributes.content ?? '').trim();
		if (adresse === KATALOG) {
			seiten.push({ adresse, titel, text: `${titel}: ${beschreibung}` });
			continue;
		}
		let inhalt = stuecke(haupt).filter((s) => s.ebene !== 1);
		// Querverweise am Ende der Baustein-Seiten weglassen, sie verwässern nur die Suche
		const ende = adresse.startsWith(KATALOG) ? inhalt.findIndex((s) => QUERVERWEISE.has(s.titel)) : -1;
		if (ende > 0) inhalt = inhalt.slice(0, ende);
		const teile = abschnitteDerSeite(adresse, titel, inhalt);
		abschnitte.push(...teile);
		if (adresse.startsWith(KATALOG)) {
			const fakt = (name) => inhalt.find((s) => s.text?.startsWith(`${name}: `))?.text.slice(name.length + 2);
			const eckdaten = [beschreibung, fakt('Zielgruppe'), fakt('Handlungsfeld'), fakt('Dauer') && `Dauer ${fakt('Dauer')}`, fakt('Aufwand') && `Aufwand ${fakt('Aufwand')}`];
			bausteine.push({ adresse, titel, text: `${titel}: ${eckdaten.filter(Boolean).join(' · ')}` });
		} else {
			seiten.push({ adresse, titel, text: titel });
			// Die Kurzbeschreibung fasst die ganze Seite zusammen und hilft der Suche
			if (teile[0] && beschreibung) teile[0].text = `${beschreibung}\n${teile[0].text}`;
		}
	}
	return { seiten, bausteine, abschnitte, verzeichnis: verzeichnis(abschnitte) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const dist = process.argv[2] ?? 'dist';
	const ziel = process.argv[3] ?? 'bot/paket/abschnitte.json';
	const d = await abschnitteAus(dist);
	if (d.abschnitte.length < 100 || d.bausteine.length < 10) throw new Error(`Zu wenig Inhalt gefunden (${d.abschnitte.length} Abschnitte, ${d.bausteine.length} Bausteine). Ist ${dist}/ vollständig gebaut?`);
	await mkdir(path.dirname(ziel), { recursive: true });
	await writeFile(ziel, JSON.stringify(d, null, '\t'));
	const zeichen = d.abschnitte.reduce((s, a) => s + a.text.length, 0);
	console.log(`${d.seiten.length} Seiten, ${d.bausteine.length} Bausteine, ${d.abschnitte.length} Abschnitte (im Mittel ${Math.round(zeichen / d.abschnitte.length)} Zeichen), Verzeichnis ${d.verzeichnis.length} Zeichen → ${ziel}`);
}
