/**
 * Prüft den fertigen Testbot so, wie er auf dem Server liegt (Webordner „vorschau“, Nachbarordner „vorschau-bot“).
 * Statt der echten Claude-API antwortet ein nachgebauter Server. Das kostet nichts und braucht keinen Schlüssel.
 *
 * Aufruf nach paket.php: node --test 'bot/test/*.test.mjs'
 * Ein anderes PHP lässt sich mit der Umgebungsvariable PHP angeben.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const bot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = path.join(bot, 'paket/probe');
const privat = path.join(server, 'vorschau-bot');
const CODE = 'probe-code-123';
const FRAGE = 'Dürfen wir vor der Grundschule Tempo 30 anordnen?';
const KATALOG = 'Katalog aller Bausteine für Unterricht, Aktionen und Elternarbeit';
const daten = JSON.parse(readFileSync(path.join(bot, 'paket/abschnitte.json'), 'utf8'));

let api; // nachgebaute Claude-API
let php; // PHP-Server mit dem Endpunkt
let adresse;
let anfragen = [];
let antworten = [];

const nutzung = { input_tokens: 1000, cache_creation_input_tokens: 4000, cache_read_input_tokens: 0, output_tokens: 300 };
const nachricht = (content, stop_reason = 'end_turn') => ({
	id: 'msg_probe', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content, stop_reason, stop_sequence: null,
	stop_details: null, container: null, context_management: null, diagnostics: null, usage: nutzung,
});
const zitat = (source, start = 0, ende = start + 1) => ({
	type: 'search_result_location', cited_text: '…', search_result_index: 0, source, title: 'Titel', start_block_index: start, end_block_index: ende,
});
const text = (t, ...citations) => ({ type: 'text', text: t, citations: citations.length ? citations : null });
const gedanke = { type: 'thinking', thinking: '', signature: 'unterschrift-123' };
const nachsuche = (id, suchwoerter) => ({ type: 'tool_use', id, name: 'website_durchsuchen', input: { suchwoerter }, caller: { type: 'direct' } });
const fehler = (status, type, message) => ({ status, body: { type: 'error', error: { type, message }, request_id: 'req_probe' } });

const config = (werte = {}) => {
	const alle = { schluessel: 'probe-schluessel', zugangscode: CODE, adresse: `http://127.0.0.1:${api.address().port}`, ...werte };
	const php = Object.entries(alle).map(([k, w]) => `'${k}' => '${w}'`).join(', ');
	writeFileSync(path.join(privat, 'config.php'), `<?php return [${php}];`);
};
const fragen = async (werte = {}) => {
	const r = await fetch(adresse, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ zugangscode: CODE, frage: FRAGE, modell: 'claude-opus-5-5', verlauf: [], ...werte }),
	});
	return { status: r.status, kopf: r.headers, ...(await r.json()) };
};
const suchergebnisse = (koerper) =>
	koerper.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).flatMap((b) => (b.type === 'tool_result' && Array.isArray(b.content) ? b.content : [b])).filter((b) => b.type === 'search_result');

before(async () => {
	rmSync(server, { recursive: true, force: true });
	mkdirSync(path.join(server, 'vorschau/bot'), { recursive: true });
	mkdirSync(privat);
	copyFileSync(path.join(bot, 'web/frage.php'), path.join(server, 'vorschau/bot/frage.php'));
	copyFileSync(path.join(bot, 'paket/server/bot.phar'), path.join(privat, 'bot.phar'));

	api = createServer((req, res) => {
		let roh = '';
		req.on('data', (d) => (roh += d));
		req.on('end', () => {
			anfragen.push({ pfad: req.url, kopf: req.headers, roh, koerper: JSON.parse(roh) });
			const a = antworten.length > 1 ? antworten.shift() : antworten[0];
			const { status = 200, body = a } = a.body ? a : {};
			res.writeHead(status, { 'Content-Type': 'application/json', 'request-id': 'req_probe' });
			res.end(JSON.stringify(body));
		});
	});
	await new Promise((ok) => api.listen(0, '127.0.0.1', ok));

	const port = 20000 + (process.pid % 20000);
	adresse = `http://127.0.0.1:${port}/bot/frage.php`;
	const [befehl, ...rest] = (process.env.PHP ?? 'php').split(' ');
	php = spawn(befehl, [...rest, '-S', `127.0.0.1:${port}`, '-t', path.join(server, 'vorschau')], { stdio: process.env.PHP_AUSGABE ? 'inherit' : 'ignore' });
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
	anfragen = [];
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
		const a = await fragen();
		assert.deepEqual([a.status, a.art], [503, 'nicht_eingerichtet']);
	}
	assert.equal(anfragen.length, 0);
});

test('schickt Claude nur Texte der Website und die Frage', async () => {
	assert.equal((await fragen()).status, 200);
	assert.equal(anfragen.length, 1);
	const { pfad, kopf, roh, koerper: k } = anfragen[0];
	assert.match(pfad, /^\/v1\/messages/);
	assert.equal(kopf['x-api-key'], 'probe-schluessel');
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
	const inhalt = k.messages[0].content;
	const funde = suchergebnisse(k);
	assert.equal(funde[0].title, 'Übersicht aller Seiten');
	assert.equal(funde[0].content.length, daten.seiten.length);
	assert.equal(funde[1].title, KATALOG);
	assert.equal(funde[1].content.length, daten.bausteine.length);
	assert.deepEqual(funde[1].cache_control, { type: 'ephemeral' });
	assert.equal(roh.split('"cache_control"').length, 2, 'genau ein Merkpunkt');
	assert.ok(funde.length >= 5 && funde.length <= 10);
	assert.ok(funde.every((f) => f.citations.enabled === true));
	assert.ok(funde.slice(2).some((f) => f.source.startsWith('https://schulwegplan.de/kommunen/rechtsrahmen/')), 'Rechtsrahmen ist dabei');
	assert.ok(funde.slice(2).every((f) => daten.abschnitte.some((a) => a.text === f.content[0].text)), 'nur Texte der Website');
	assert.ok(funde.slice(2).reduce((s, f) => s + f.content[0].text.length, 0) <= 11000);
	assert.equal(inhalt.at(-1).type, 'text');
	assert.ok(inhalt.at(-1).text.endsWith(`Frage:\n${FRAGE}`));
});

test('macht aus Zitaten Links auf die richtigen Seiten', async () => {
	const recht = daten.abschnitte.find((a) => a.adresse.startsWith('/kommunen/rechtsrahmen/#tempo-30'));
	assert.ok(recht, 'Abschnitt zu Tempo 30 gibt es');
	antworten = [
		nachricht([
			gedanke,
			text('Ja. ', zitat(`https://schulwegplan.de${recht.adresse}`)),
			text('Dazu passen zwei Bausteine', zitat(KATALOG, 2, 4)),
			text(' und noch einmal Tempo 30.', zitat(`https://schulwegplan.de${recht.adresse}`), zitat('https://boese.example/')),
			text(' Ende.'),
		]),
	];
	const a = await fragen();
	assert.equal(a.status, 200);
	assert.deepEqual(a.teile.map((t) => t.quellen), [[1], [2, 3], [1], []]);
	assert.equal(a.teile.map((t) => t.text).join(''), 'Ja. Dazu passen zwei Bausteine und noch einmal Tempo 30. Ende.');
	assert.deepEqual(a.quellen.map((q) => q.adresse), [recht.adresse, daten.bausteine[2].adresse, daten.bausteine[3].adresse]);
	assert.ok(a.quellen[0].titel.startsWith('Rechtsrahmen für sichere Schulwege › '));
	assert.ok(daten.bausteine[2].text.startsWith(`${a.quellen[1].titel}: `));
	assert.equal(a.kosten, 0.03); // 1.000 × 4 $ + 4.000 × 5 $ + 300 × 20 $ je Million
	assert.deepEqual([a.modell, a.nachgesucht, a.gekuerzt], ['claude-opus-5-5', 0, false]);
});

test('sucht nach, wenn Claude darum bittet, höchstens zweimal', async () => {
	antworten = [
		nachricht([gedanke, nachsuche('toolu_1', 'Warnweste Dunkelheit Reflektoren')], 'tool_use'),
		nachricht([nachsuche('toolu_2', 'Xylophonquatsch'), nachsuche('toolu_3', 'Laufbus')], 'tool_use'),
		nachricht([text('Gefunden.')]),
	];
	const a = await fragen();
	assert.deepEqual([a.status, a.nachgesucht, a.kosten], [200, 2, 0.09]);
	assert.equal(anfragen.length, 3);
	assert.deepEqual(anfragen.map((x) => x.koerper.tool_choice.type), ['auto', 'auto', 'none']);

	const [, assistent, ergebnis] = anfragen[1].koerper.messages;
	assert.equal(assistent.role, 'assistant');
	assert.equal(assistent.content[0].signature, 'unterschrift-123', 'Gedanken gehen unverändert zurück');
	assert.deepEqual(assistent.content[1].input, { suchwoerter: 'Warnweste Dunkelheit Reflektoren' });
	assert.equal(ergebnis.content[0].type, 'tool_result');
	assert.equal(ergebnis.content[0].tool_use_id, 'toolu_1');
	assert.ok(ergebnis.content[0].content.every((b) => b.type === 'search_result'));
	assert.ok(ergebnis.content[0].content.some((b) => b.source.includes('/bausteine/gesehen-werden/')));

	const letzte = anfragen[2].koerper.messages.at(-1).content;
	assert.deepEqual(letzte.map((b) => b.tool_use_id), ['toolu_2', 'toolu_3']);
	assert.equal(typeof letzte[0].content, 'string', 'ohne Treffer kommt ein Satz zurück');
	const texte = suchergebnisse(anfragen[2].koerper).map((b) => b.content[0].text);
	assert.equal(new Set(texte).size, texte.length, 'kein Abschnitt doppelt');
	assert.deepEqual(anfragen[2].koerper.messages.slice(0, 3), anfragen[1].koerper.messages, 'der bisherige Verlauf bleibt unverändert');
});

test('kennt die letzten drei Fragen des Gesprächs', async () => {
	const verlauf = [1, 2, 3, 4].map((n) => ({ frage: `Frage ${n} zum Laufbus`, antwort: `Antwort ${n}` }));
	await fragen({ frage: 'Wie lange dauert das?', verlauf });
	const m = anfragen[0].koerper.messages;
	assert.deepEqual(m.map((x) => x.role), ['user', 'assistant', 'user', 'assistant', 'user', 'assistant', 'user']);
	assert.equal(m[0].content[0].title, 'Übersicht aller Seiten');
	assert.equal(m[0].content.at(-1).text, 'Frage 2 zum Laufbus');
	assert.equal(m[1].content, 'Antwort 2');
	assert.ok(m[6].content.some((b) => b.source?.includes('/bausteine/walking-bus-lebend/')), 'die vorige Frage hilft bei der Suche');
});

test('nutzt Haiku ohne Ausweichmodell', async () => {
	const a = await fragen({ modell: 'claude-haiku-5-5' });
	assert.equal(a.status, 200);
	const { kopf, koerper } = anfragen[0];
	assert.equal(koerper.model, 'claude-haiku-5-5');
	assert.deepEqual(koerper.output_config, { effort: 'medium' });
	assert.ok(!('fallbacks' in koerper) && !/fallback/.test(kopf['anthropic-beta'] ?? ''));
	assert.equal(a.kosten, 0.00075); // 1.000 × 0,10 $ + 4.000 × 0,125 $ + 300 × 0,50 $ je Million
});

test('meldet abgelehnte, leere und gekürzte Antworten', async () => {
	antworten = [nachricht([], 'refusal')];
	assert.deepEqual(await fragen().then((a) => [a.status, a.art]), [422, 'abgelehnt']);
	antworten = [nachricht([gedanke])];
	assert.deepEqual(await fragen().then((a) => [a.status, a.art]), [502, 'leer']);
	antworten = [nachricht([text('Das ist')], 'max_tokens')];
	assert.deepEqual(await fragen().then((a) => [a.status, a.gekuerzt]), [200, true]);
});

test('übersetzt Fehler der Claude-API in verständliche Meldungen', async () => {
	const faelle = [
		[fehler(401, 'authentication_error', 'invalid x-api-key'), 503, 'schluessel', 1],
		[fehler(402, 'billing_error', 'billing'), 503, 'guthaben', 1],
		[fehler(400, 'invalid_request_error', 'You have reached your specified workspace API usage limits. You will regain access on 2027-01-01.'), 503, 'ausgabenlimit', 1],
		[fehler(400, 'invalid_request_error', 'messages: something else'), 502, 'claude', 1],
		[fehler(429, 'rate_limit_error', 'slow down'), 503, 'ausgelastet', 2],
		[fehler(529, 'overloaded_error', 'Overloaded'), 503, 'ausgelastet', 2],
	];
	for (const [antwort, status, art, versuche] of faelle) {
		anfragen = [];
		antworten = [antwort];
		const a = await fragen();
		assert.deepEqual([a.status, a.art, anfragen.length], [status, art, versuche], JSON.stringify(antwort));
		assert.ok(a.fehler.length > 20 && !a.fehler.includes('probe-schluessel'));
	}
	config({ adresse: 'http://127.0.0.1:9' });
	assert.deepEqual(await fragen().then((a) => [a.status, a.art]), [504, 'verbindung']);
});

test('prüft Zugangscode und Eingaben, bevor etwas Geld kostet', async () => {
	assert.deepEqual(await fragen({ zugangscode: 'falsch' }).then((a) => [a.status, a.art]), [401, 'zugangscode']);
	assert.deepEqual(await fragen({ frage: '' }).then((a) => [a.status, a.art]), [400, 'frage']);
	assert.deepEqual(await fragen({ frage: 'ä'.repeat(601) }).then((a) => [a.status, a.art]), [400, 'zu_lang']);
	assert.deepEqual(await fragen({ frage: ['x'] }).then((a) => [a.status, a.art]), [400, 'anfrage']);
	assert.deepEqual(await fragen({ modell: 'claude-fable-5-2' }).then((a) => [a.status, a.art]), [400, 'modell']);
	const kaputt = await fetch(adresse, { method: 'POST', body: 'kein JSON' });
	assert.equal(kaputt.status, 400);
	const riesig = await fetch(adresse, { method: 'POST', body: JSON.stringify({ zugangscode: CODE, frage: FRAGE, muell: 'x'.repeat(70000) }) });
	assert.equal(riesig.status, 400);
	assert.equal((await fetch(adresse, { method: 'PUT' })).status, 405);
	assert.equal(anfragen.length, 0);
	assert.equal(await fragen({ frage: 'ä'.repeat(600) }).then((a) => a.status), 200);
});

test('hält Tagesgrenze und Sperre nach falschen Codes ein', async () => {
	const jetzt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
	const stand = (fragen, falsch) => {
		rmSync(path.join(privat, 'daten'), { recursive: true, force: true });
		mkdirSync(path.join(privat, 'daten'));
		writeFileSync(path.join(privat, 'daten/zaehler.json'), JSON.stringify({ tag: jetzt.slice(0, 10), stunde: jetzt.slice(0, 13), fragen, falsch }));
	};
	stand(99, 0);
	assert.equal((await fragen()).status, 200);
	assert.deepEqual(await fragen().then((a) => [a.status, a.art]), [429, 'tagesgrenze']);
	stand(0, 19);
	assert.equal((await fragen({ zugangscode: 'falsch' })).status, 401);
	assert.deepEqual(await fragen().then((a) => [a.status, a.art]), [429, 'gesperrt']);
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

test('das Paket enthält keine Zugangsdaten aus dem Test', () => {
	const c = readFileSync(path.join(bot, 'paket/server/config.php'), 'utf8');
	assert.ok(!c.includes('probe-schluessel'));
	assert.ok(existsSync(path.join(bot, 'paket/server/.htaccess')));
});
