/**
 * Prüft den fertigen Testbot so, wie er auf dem Server liegt (Webordner „vorschau“, Nachbarordner „vorschau-bot“),
 * und am Ende die Skripte zugang.php und messen.php.
 * Statt der echten Claude-API antwortet ein nachgebauter Server. Das kostet nichts und braucht keinen Schlüssel.
 * Seiten und Abschnitte für die Prüfungen kommen aus dem Index, damit Textänderungen auf der Website nichts kaputt machen.
 *
 * Aufruf nach paket.php: node --test 'bot/test/*.test.mjs'
 * Ein anderes PHP lässt sich mit der Umgebungsvariable PHP angeben.
 */
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const bot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = path.join(bot, 'paket/probe');
const privat = path.join(server, 'vorschau-bot');
const [PHP, ...PHP_ARGUMENTE] = (process.env.PHP ?? 'php').split(' ');
const CODE = 'probe-code-123';
const FRAGE = 'Dürfen wir vor der Grundschule Tempo 30 anordnen?';
const WEBSITE = 'https://schulwegplan.de';
const KATALOG = 'Bausteine aus dem Katalog';

const daten = JSON.parse(readFileSync(path.join(bot, 'paket/abschnitte.json'), 'utf8'));
const kapitel = daten.abschnitte.map((a, nr) => ({ nr, ...a })).filter((a) => a.adresse.includes('#'));
const [erster, zweiter] = [kapitel[3], kapitel.findLast((a) => a.text.length < 1500)];
const bausteinAbschnitt = (b) => daten.abschnitte.findIndex((a) => a.adresse === b.adresse);
const [laufen, fahren] = [daten.bausteine[5], daten.bausteine[20]];

let api; // nachgebaute Claude-API
let php; // PHP-Server mit dem Endpunkt
let adresse;
let auswahlen; // Anfragen an das kleine Modell, das die Abschnitte aussucht
let anfragen; // Anfragen an das Modell, das die Antwort schreibt
let auswahl; // Antworten auf beides
let antworten;

const nutzung = { input_tokens: 1000, cache_creation_input_tokens: 4000, cache_read_input_tokens: 0, output_tokens: 300 };
const nachricht = (content, stop_reason = 'end_turn', usage = nutzung) => ({
	id: 'msg_probe', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content, stop_reason, stop_sequence: null,
	stop_details: null, container: null, context_management: null, diagnostics: null, usage,
});
const wahl = (abschnitte = [], bausteine = []) =>
	nachricht([{ type: 'text', text: JSON.stringify({ abschnitte, bausteine }), citations: null }], 'end_turn', { input_tokens: 200, cache_creation_input_tokens: 0, cache_read_input_tokens: 50000, output_tokens: 100 });
const KOSTEN_AUSWAHL = 0.00057; // 200 × 0,10 $ + 50.000 × 0,01 $ + 100 × 0,50 $ je Million
const zitat = (source, start = 0, ende = start + 1) => ({
	type: 'search_result_location', cited_text: '…', search_result_index: 0, source, title: 'Titel', start_block_index: start, end_block_index: ende,
});
const text = (t, ...citations) => ({ type: 'text', text: t, citations: citations.length ? citations : null });
const gedanke = { type: 'thinking', thinking: '', signature: 'unterschrift-123' };
const nachsuche = (id, suchwoerter) => ({ type: 'tool_use', id, name: 'website_durchsuchen', input: { suchwoerter }, caller: { type: 'direct' } });
const fehler = (status, type, message) => ({ status, body: { type: 'error', error: { type, message }, request_id: 'req_probe' } });

const config = (werte = {}) => {
	const alle = { schluessel: 'probe-schluessel', zugangscode: CODE, adresse: `http://127.0.0.1:${api.address().port}`, ...werte };
	const eintraege = Object.entries(alle).map(([k, w]) => `'${k}' => '${w}'`).join(', ');
	writeFileSync(path.join(privat, 'config.php'), `<?php return [${eintraege}];`);
};
const fragen = async (werte = {}) => {
	const r = await fetch(adresse, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ zugangscode: CODE, frage: FRAGE, modell: 'claude-opus-5-5', verlauf: [], ...werte }),
	});
	return { status: r.status, ...(await r.json()) };
};
const ergebnis = async (werte) => {
	const a = await fragen(werte);
	return [a.status, a.art];
};
const skript = (argumente, umgebung = {}) => promisify(execFile)(PHP, [...PHP_ARGUMENTE, ...argumente], { env: { ...process.env, ...umgebung } });
const suchergebnisse = (koerper) =>
	koerper.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).flatMap((b) => (b.type === 'tool_result' && Array.isArray(b.content) ? b.content : [b])).filter((b) => b.type === 'search_result');
const abschnitte = (koerper) => suchergebnisse(koerper).filter((b) => b.source.startsWith(WEBSITE));

before(async () => {
	rmSync(server, { recursive: true, force: true });
	mkdirSync(path.join(server, 'vorschau/bot'), { recursive: true });
	mkdirSync(privat);
	copyFileSync(path.join(bot, 'web/frage.php'), path.join(server, 'vorschau/bot/frage.php'));
	copyFileSync(path.join(bot, 'paket/server/bot.phar'), path.join(privat, 'bot.phar'));

	api = createServer((req, res) => {
		// Ohne setEncoding würde jedes Datenpaket einzeln gelesen. Ein Umlaut oder Strich an der Paketgrenze würde dann zu zwei Ersatzzeichen.
		req.setEncoding('utf8');
		let roh = '';
		req.on('data', (d) => (roh += d));
		req.on('end', () => {
			const koerper = JSON.parse(roh);
			const suchtAus = Boolean(koerper.output_config?.format);
			(suchtAus ? auswahlen : anfragen).push({ pfad: req.url, kopf: req.headers, roh, koerper });
			const a = suchtAus ? auswahl : antworten.length > 1 ? antworten.shift() : antworten[0];
			const { status = 200, body = a } = a.body ? a : {};
			res.writeHead(status, { 'Content-Type': 'application/json', 'request-id': 'req_probe' });
			res.end(JSON.stringify(body));
		});
	});
	await new Promise((ok) => api.listen(0, '127.0.0.1', ok));

	const port = 20000 + (process.pid % 20000);
	adresse = `http://127.0.0.1:${port}/bot/frage.php`;
	// Der eingebaute Server nutzt OPcache. Ohne diese Einstellung gilt eine neu geschriebene config.php erst bis zu 2 Sekunden später.
	const opcache = ['-d', 'opcache.validate_timestamps=1', '-d', 'opcache.revalidate_freq=0'];
	php = spawn(PHP, [...PHP_ARGUMENTE, ...opcache, '-S', `127.0.0.1:${port}`, '-t', path.join(server, 'vorschau')], { stdio: process.env.PHP_AUSGABE ? 'inherit' : 'ignore' });
	for (let i = 0; i < 100; i++) {
		if (await fetch(adresse).then(() => true, () => false)) return;
		await new Promise((ok) => setTimeout(ok, 200));
	}
	throw new Error('PHP-Server startet nicht');
});
after(() => {
	php?.kill();
	api?.close();
	rmSync(server, { recursive: true, force: true });
});
beforeEach(() => {
	rmSync(path.join(privat, 'daten'), { recursive: true, force: true });
	auswahlen = [];
	anfragen = [];
	auswahl = wahl();
	antworten = [nachricht([text('Antwort.')])];
	config();
});

test('meldet, ob er eingerichtet ist', async () => {
	const r = await fetch(adresse);
	assert.deepEqual(await r.json(), { bereit: true });
	assert.equal(r.headers.get('cache-control'), 'no-store');
	assert.match(r.headers.get('x-robots-tag'), /noindex/);
	for (const fehlt of [{ schluessel: '' }, { zugangscode: '' }, { zugangscode: 'kurz' }]) {
		config(fehlt);
		assert.deepEqual(await (await fetch(adresse)).json(), { bereit: false });
		assert.deepEqual(await ergebnis(), [503, 'nicht_eingerichtet']);
	}
	assert.equal(auswahlen.length + anfragen.length, 0);
});

test('lässt zuerst das kleine Modell aus dem Inhaltsverzeichnis wählen', async () => {
	const verlauf = [1, 2, 3].map((n) => ({ frage: `Frühere Frage ${n}`, antwort: `Frühere Antwort ${n} ${'x'.repeat(900)}` }));
	assert.equal((await fragen({ verlauf })).status, 200);
	assert.equal(auswahlen.length, 1);
	const { pfad, roh, koerper: k } = auswahlen[0];
	assert.equal(pfad, '/v1/messages');
	assert.equal(k.model, 'claude-haiku-5-5');
	assert.equal(k.output_config.effort, 'low');
	assert.equal(k.output_config.format.type, 'json_schema');
	assert.deepEqual(k.output_config.format.schema.required, ['abschnitte', 'bausteine']);
	assert.equal(k.output_config.format.schema.additionalProperties, false);
	assert.ok(!('tools' in k) && !('fallbacks' in k) && !('thinking' in k));
	assert.equal(k.system.length, 2);
	assert.equal(k.system[1].text, daten.verzeichnis);
	assert.deepEqual(k.system[1].cache_control, { type: 'ephemeral' });
	assert.ok(daten.verzeichnis.length < 200_000, 'ab 100.000 Token wird das kleine Modell fünfmal so teuer');
	assert.ok(daten.verzeichnis.includes(`\n${erster.nr} ${erster.pfad}: `), 'Nummern passen zu den Abschnitten');
	const frage = k.messages[0].content;
	assert.ok(frage.endsWith(`Frage:\n${FRAGE}`));
	assert.ok(!frage.includes('Frühere Frage 1') && frage.includes('Frühere Frage 2') && frage.includes('Frühere Antwort 3'));
	assert.ok(frage.length < 1800, 'frühere Antworten werden gekürzt');
	assert.ok(!roh.includes(CODE));
});

test('schickt dem großen Modell nur Texte der Website und die Frage', async () => {
	auswahl = wahl([zweiter.nr, erster.nr, 999999, -1, erster.nr]);
	assert.equal((await fragen()).status, 200);
	assert.equal(anfragen.length, 1);
	const { pfad, kopf, roh, koerper: k } = anfragen[0];
	assert.match(pfad, /^\/v1\/messages/);
	assert.ok([kopf.authorization, kopf['x-api-key']].some((h) => h?.includes('probe-schluessel')));
	assert.match(kopf['anthropic-beta'], /server-side-fallback-2026-07-01/);
	assert.equal(k.model, 'claude-opus-5-5');
	assert.equal(k.max_tokens, 4000);
	assert.equal(k.fallbacks, 'default');
	assert.deepEqual(k.output_config, { effort: 'low' });
	assert.deepEqual(k.tool_choice, { type: 'auto' });
	assert.equal(k.tools[0].name, 'website_durchsuchen');
	assert.deepEqual(k.tools[0].input_schema.required, ['suchwoerter']);
	assert.match(k.system, /Frage-und-Antwort-Hilfe von schulwegplan\.de/);
	assert.ok(!('thinking' in k) && !('temperature' in k));
	assert.doesNotMatch(roh, /"(cacheControl|inputSchema|toolUseID|maxTokens|outputConfig|toolChoice)"/, 'Namen müssen so ankommen, wie die API sie erwartet');
	assert.ok(!roh.includes(CODE), 'der Zugangscode geht nicht an Claude');

	assert.equal(k.messages.length, 1);
	const uebersicht = suchergebnisse(k)[0];
	assert.equal(uebersicht.title, 'Übersicht aller Seiten');
	assert.equal(uebersicht.content.length, daten.seiten.length);
	assert.deepEqual(uebersicht.cache_control, { type: 'ephemeral' });
	assert.equal(roh.split('"cache_control"').length, 2, 'genau ein Merkpunkt');
	assert.ok(suchergebnisse(k).every((f) => f.citations.enabled === true));
	assert.ok(!suchergebnisse(k).some((f) => f.source === KATALOG), 'ohne passende Bausteine keine Liste');

	const texte = abschnitte(k).map((f) => f.content[0].text);
	assert.deepEqual(texte.slice(0, 2), [zweiter.text, erster.text], 'ausgewählte Abschnitte stehen vorn, ungültige Nummern fallen weg');
	assert.ok(texte.length > 2 && texte.length <= 5, 'die Wortsuche ergänzt höchstens drei');
	assert.equal(new Set(texte).size, texte.length);
	assert.ok(texte.every((t) => daten.abschnitte.some((a) => a.text === t)));
	assert.equal(k.messages[0].content.at(-1).type, 'text');
	assert.ok(k.messages[0].content.at(-1).text.endsWith(`Frage:\n${FRAGE}`));
});

test('macht aus Zitaten Links auf die richtigen Seiten', async () => {
	auswahl = wahl([erster.nr], [bausteinAbschnitt(laufen), erster.nr, bausteinAbschnitt(fahren), bausteinAbschnitt(laufen)]);
	antworten = [
		nachricht([
			gedanke,
			text('Ja. ', zitat(WEBSITE + erster.adresse)),
			text('Dazu passen zwei Bausteine', zitat(KATALOG, 0, 2)),
			text(' und noch einmal das Erste.', zitat(WEBSITE + erster.adresse), zitat('https://boese.example/')),
			text(' Ende.'),
			text('Kontakt', zitat('Übersicht aller Seiten', daten.seiten.findIndex((s) => s.adresse === '/kontakt/'))),
		]),
	];
	const a = await fragen();
	assert.equal(a.status, 200);
	const liste = suchergebnisse(anfragen[0].koerper).find((f) => f.source === KATALOG);
	assert.deepEqual(liste.content.map((b) => b.text), [laufen.text, fahren.text], 'nur Bausteine, jeder einmal');
	assert.deepEqual(a.teile.map((t) => t.quellen), [[1], [2, 3], [1], [], [4]]);
	assert.equal(a.teile.map((t) => t.text).join(''), 'Ja. Dazu passen zwei Bausteine und noch einmal das Erste. Ende.Kontakt');
	assert.deepEqual(a.quellen, [
		{ titel: `${erster.titel} › ${erster.pfad}`, adresse: erster.adresse },
		{ titel: laufen.titel, adresse: laufen.adresse },
		{ titel: fahren.titel, adresse: fahren.adresse },
		{ titel: 'Kontakt', adresse: '/kontakt/' },
	]);
	assert.equal(a.kosten, 0.03 + KOSTEN_AUSWAHL); // 1.000 × 4 $ + 4.000 × 5 $ + 300 × 20 $ je Million
	assert.deepEqual([a.modell, a.vorauswahl, a.nachgesucht, a.gekuerzt], ['claude-opus-5-5', true, 0, false]);
});

test('kommt ohne die Auswahl aus, wenn sie fehlschlägt', async () => {
	for (const panne of [fehler(529, 'overloaded_error', 'Overloaded'), nachricht([], 'refusal'), nachricht([text('{"abschnitte": [1')], 'max_tokens')]) {
		auswahlen = [];
		anfragen = [];
		auswahl = panne;
		const a = await fragen({ frage: `Was steht auf der Website zu „${erster.pfad}“?` });
		assert.deepEqual([a.status, a.vorauswahl], [200, false]);
		assert.equal(auswahlen.length, 1, 'kein zweiter Versuch');
		const funde = suchergebnisse(anfragen[0].koerper);
		assert.equal(funde.find((f) => f.source === KATALOG).content.length, daten.bausteine.length, 'dann der ganze Katalog');
		assert.ok(funde.some((f) => f.source === WEBSITE + erster.adresse), 'die Wortsuche findet die Überschrift');
		assert.ok(abschnitte(anfragen[0].koerper).length <= 10);
		assert.ok(abschnitte(anfragen[0].koerper).reduce((s, f) => s + f.content[0].text.length, 0) <= 12000);
	}
});

test('sucht nach, wenn Claude darum bittet, höchstens zweimal', async () => {
	antworten = [
		nachricht([gedanke, nachsuche('toolu_1', laufen.titel)], 'tool_use'),
		nachricht([nachsuche('toolu_2', 'Xylophonquatsch'), nachsuche('toolu_3', fahren.titel)], 'tool_use'),
		nachricht([text('Gefunden.')]),
	];
	const a = await fragen();
	assert.deepEqual([a.status, a.nachgesucht, a.kosten], [200, 2, 0.09 + KOSTEN_AUSWAHL]);
	assert.equal(anfragen.length, 3);
	assert.equal(auswahlen.length, 1);
	assert.deepEqual(anfragen.map((x) => x.koerper.tool_choice.type), ['auto', 'auto', 'none']);

	const [, assistent, gefunden] = anfragen[1].koerper.messages;
	assert.equal(assistent.role, 'assistant');
	assert.equal(assistent.content[0].signature, 'unterschrift-123', 'Gedanken gehen unverändert zurück');
	assert.deepEqual(assistent.content[1].input, { suchwoerter: laufen.titel });
	assert.equal(gefunden.content[0].type, 'tool_result');
	assert.equal(gefunden.content[0].tool_use_id, 'toolu_1');
	assert.ok(gefunden.content[0].content.every((b) => b.type === 'search_result'));
	assert.ok(suchergebnisse(anfragen[1].koerper).some((b) => b.source === WEBSITE + laufen.adresse));

	const letzte = anfragen[2].koerper.messages.at(-1).content;
	assert.deepEqual(letzte.map((b) => b.tool_use_id), ['toolu_2', 'toolu_3']);
	assert.equal(typeof letzte[0].content, 'string', 'ohne Treffer kommt ein Satz zurück');
	const texte = abschnitte(anfragen[2].koerper).map((b) => b.content[0].text);
	assert.equal(new Set(texte).size, texte.length, 'kein Abschnitt doppelt');
	assert.deepEqual(anfragen[2].koerper.messages.slice(0, 3), anfragen[1].koerper.messages, 'der bisherige Verlauf bleibt unverändert');
});

test('kennt die letzten drei Fragen des Gesprächs', async () => {
	const verlauf = [1, 2, 3, 4].map((n) => ({ frage: `Frage ${n} zu ${laufen.titel}`, antwort: `Antwort ${n}` }));
	await fragen({ frage: 'Wie lange dauert das?', verlauf });
	const m = anfragen[0].koerper.messages;
	assert.deepEqual(m.map((x) => x.role), ['user', 'assistant', 'user', 'assistant', 'user', 'assistant', 'user']);
	assert.equal(m[0].content[0].title, 'Übersicht aller Seiten');
	assert.equal(m[0].content.at(-1).text, `Frage 2 zu ${laufen.titel}`);
	assert.equal(m[1].content, 'Antwort 2');
	assert.ok(m[6].content.some((b) => b.source === WEBSITE + laufen.adresse), 'die vorige Frage hilft bei der Wortsuche');
});

test('nutzt Haiku ohne Ausweichmodell', async () => {
	const a = await fragen({ modell: 'claude-haiku-5-5' });
	assert.equal(a.status, 200);
	const { kopf, koerper } = anfragen[0];
	assert.equal(koerper.model, 'claude-haiku-5-5');
	assert.deepEqual(koerper.output_config, { effort: 'medium' });
	assert.ok(!('fallbacks' in koerper) && !/fallback/.test(kopf['anthropic-beta'] ?? ''));
	assert.equal(a.kosten, 0.00132); // 1.000 × 0,10 $ + 4.000 × 0,125 $ + 300 × 0,50 $ je Million, dazu die Auswahl
});

test('meldet abgelehnte, leere und gekürzte Antworten', async () => {
	antworten = [nachricht([], 'refusal')];
	assert.deepEqual(await ergebnis(), [422, 'abgelehnt']);
	antworten = [nachricht([gedanke])];
	assert.deepEqual(await ergebnis(), [502, 'leer']);
	antworten = [nachricht([text('Das ist')], 'max_tokens')];
	assert.deepEqual(await fragen().then((a) => [a.status, a.gekuerzt]), [200, true]);
});

test('übersetzt Fehler der Claude-API in verständliche Meldungen', async () => {
	const faelle = [
		[fehler(401, 'authentication_error', 'invalid x-api-key'), 503, 'schluessel', 1],
		[fehler(402, 'billing_error', 'billing'), 503, 'guthaben', 1],
		[fehler(400, 'invalid_request_error', 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.'), 503, 'guthaben', 1],
		[fehler(400, 'invalid_request_error', 'You have reached your specified workspace API usage limits. You will regain access on 2027-01-01.'), 503, 'ausgabenlimit', 1],
		[fehler(400, 'invalid_request_error', 'messages: something else'), 502, 'claude', 1],
		[fehler(429, 'rate_limit_error', 'slow down'), 503, 'ausgelastet', 2],
		[fehler(529, 'overloaded_error', 'Overloaded'), 503, 'ausgelastet', 2],
	];
	for (const [antwort, status, art, versuche] of faelle) {
		anfragen = [];
		auswahl = antwort;
		antworten = [antwort];
		const a = await fragen();
		assert.deepEqual([a.status, a.art, anfragen.length], [status, art, versuche], JSON.stringify(antwort));
		assert.ok(a.fehler.length > 20 && !a.fehler.includes('probe-schluessel'));
	}
	config({ adresse: 'http://127.0.0.1:9' });
	assert.deepEqual(await ergebnis(), [504, 'verbindung']);
});

test('sieht eine geänderte config.php sofort, auch wenn OPcache sie schon kennt', async () => {
	// OPcache nimmt eine PHP-Datei erst auf, wenn sie mindestens 2 Sekunden alt ist, und schaut danach üblicherweise nur alle
	// 2 Sekunden nach, ob sie sich geändert hat. Die Prüfungen schreiben config.php laufend neu und erwarten die neue Fassung sofort.
	// Ohne revalidate_freq=0 beim Start des Servers ging hier die nächste Anfrage noch an die alte Adresse (Lauf vom 21.12.2026).
	const vorhin = new Date(Date.now() - 60_000);
	utimesSync(path.join(privat, 'config.php'), vorhin, vorhin);
	assert.equal((await fragen()).status, 200);
	config({ adresse: 'http://127.0.0.1:9' });
	assert.deepEqual(await ergebnis(), [504, 'verbindung']);
});

test('prüft Zugangscode und Eingaben, bevor etwas Geld kostet', async () => {
	assert.deepEqual(await ergebnis({ zugangscode: 'falsch' }), [401, 'zugangscode']);
	assert.deepEqual(await ergebnis({ frage: '' }), [400, 'frage']);
	assert.deepEqual(await ergebnis({ frage: 'ä'.repeat(601) }), [400, 'zu_lang']);
	assert.deepEqual(await ergebnis({ frage: ['x'] }), [400, 'anfrage']);
	assert.deepEqual(await ergebnis({ modell: 'claude-fable-5-2' }), [400, 'modell']);
	const kaputt = await fetch(adresse, { method: 'POST', body: 'kein JSON' });
	assert.equal(kaputt.status, 400);
	const riesig = await fetch(adresse, { method: 'POST', body: JSON.stringify({ zugangscode: CODE, frage: FRAGE, muell: 'x'.repeat(70000) }) });
	assert.equal(riesig.status, 400);
	assert.equal((await fetch(adresse, { method: 'PUT' })).status, 405);
	assert.equal(auswahlen.length + anfragen.length, 0);
	assert.equal((await fragen({ frage: 'ä'.repeat(600) })).status, 200);
});

test('hält Tagesgrenze und Sperre nach falschen Codes ein', async () => {
	const jetzt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
	const stand = (gestellt, falsch) => {
		rmSync(path.join(privat, 'daten'), { recursive: true, force: true });
		mkdirSync(path.join(privat, 'daten'));
		writeFileSync(path.join(privat, 'daten/zaehler.json'), JSON.stringify({ tag: jetzt.slice(0, 10), stunde: jetzt.slice(0, 13), fragen: gestellt, falsch }));
	};
	stand(99, 0);
	assert.equal((await fragen()).status, 200);
	assert.deepEqual(await ergebnis(), [429, 'tagesgrenze']);
	stand(0, 19);
	assert.deepEqual(await ergebnis({ zugangscode: 'falsch' }), [401, 'zugangscode']);
	assert.deepEqual(await ergebnis(), [429, 'gesperrt']);
	assert.equal(auswahlen.length, 1);
	assert.equal(anfragen.length, 1);
});

test('speichert keine Fragen und Antworten', async () => {
	antworten = [nachricht([text('Geheime Antwort 4711')])];
	assert.equal((await fragen({ frage: 'Geheime Frage 0815?' })).status, 200);
	assert.deepEqual(readdirSync(path.join(privat, 'daten')), ['zaehler.json']);
	assert.deepEqual(Object.keys(JSON.parse(readFileSync(path.join(privat, 'daten/zaehler.json'), 'utf8'))), ['tag', 'stunde', 'fragen', 'falsch']);
	assert.equal(statSync(path.join(privat, 'daten')).mode & 0o077, 0, 'Ordner nur für den eigenen Benutzer lesbar');
	assert.deepEqual(readdirSync(privat).sort(), ['bot.phar', 'config.php', 'daten']);
});

test('das Paket kommt ohne Zugangsdaten, erst zugang.php schreibt sie hinein', async () => {
	assert.deepEqual(readdirSync(path.join(bot, 'paket/server')).sort(), ['.htaccess', 'bot.phar']);

	const ziel = path.join(server, 'zugang');
	const zugang = async (ANTHROPIC_API_KEY, BOT_ZUGANGSCODE) => (await skript([path.join(bot, 'skripte/zugang.php'), ziel], { ANTHROPIC_API_KEY, BOT_ZUGANGSCODE })).stdout;
	mkdirSync(ziel);
	const code = `Rad'fahr "prüfung" \\n $x`;
	const ausgabe = await zugang(' sk-ant-probe ', code);
	assert.ok(!ausgabe.includes('sk-ant-probe') && !ausgabe.includes(code) && !ausgabe.includes('::'));
	const { stdout } = await skript(['-r', `echo json_encode(require '${ziel}/config.php');`]);
	assert.deepEqual(JSON.parse(stdout), { schluessel: 'sk-ant-probe', zugangscode: code });
	assert.equal(statSync(path.join(ziel, 'config.php')).mode & 0o077, 0, 'nur für den eigenen Benutzer lesbar');
	assert.match(await zugang('', 'kurz'), /^::notice .*ANTHROPIC_API_KEY fehlt, BOT_ZUGANGSCODE hat weniger als 8 Zeichen/);
	assert.match(await zugang('geheim-123', code), /^::notice .*beginnt nicht mit „sk-ant-“\n$/);
});

test('messen.php stellt die Probefragen und schreibt einen Bericht', async () => {
	const messen = (...was) => skript([path.join(bot, 'skripte/messen.php'), ...was], { ANTHROPIC_API_KEY: 'probe-schluessel', ANTHROPIC_BASE_URL: `http://127.0.0.1:${api.address().port}` });
	const bericht = () => readFileSync(path.join(bot, 'paket/bericht.md'), 'utf8');

	auswahl = wahl([erster.nr]);
	assert.match((await messen('auswahl', '3')).stdout, /3 Fragen, 0 Fehler/);
	assert.deepEqual([auswahlen.length, anfragen.length], [3, 0]);
	assert.ok(bericht().includes(`Gewählt: ${erster.adresse}`));

	antworten = [nachricht([text('Antwort. ', zitat(WEBSITE + erster.adresse)), text('Ende')])];
	assert.match((await messen('claude-haiku-5-5', '2')).stdout, /2 Fragen, 0 Fehler/);
	assert.equal(anfragen.length, 2);
	assert.ok(bericht().includes('Antwort. [1] Ende'));

	anfragen = [];
	await messen('claude-opus-5-5', '10', '0.1'); // jede Frage kostet hier gut 3 US-Cent
	assert.equal(anfragen.length, 3);
	assert.match(bericht(), /3 Fragen, 0 Fehler[\s\S]*Höchstbetrag von 0\.1 US-Dollar erreicht/);

	antworten = [fehler(400, 'invalid_request_error', 'So geht das nicht')];
	await assert.rejects(messen('claude-opus-5-5'), { code: 1 });
	assert.match(bericht(), /So geht das nicht[\s\S]*Abgebrochen:\*\* 3 Fehler in Folge/);
	await assert.rejects(messen('claude-fable-5-2'), { code: 1 });
});
