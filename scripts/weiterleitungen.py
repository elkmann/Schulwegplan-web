"""
Erzeugt public/.htaccess mit 301-Weiterleitungen der alten Adressen (bullet.so/Notion) auf die neuen.
Aufruf: python3 scripts/weiterleitungen.py
Die Liste EINZELN ordnet Seiten direkt zu; MUSTER fängt Unterseiten alter Notion-Tabellen ab.
Groß-/Kleinschreibung und fehlender Schrägstrich am Ende werden toleriert.
"""
import re
from pathlib import Path

LF = '/schulen/leitfaden-weiterfuehrende-schulen'
EINZELN = {
	'bestandsaufnahme': f'{LF}/bestandsaufnahme/',
	'massnahmen': f'{LF}/massnahmen/',
	'umsetzung': f'{LF}/umsetzung/',
	'vision': f'{LF}/vision/',
	'handlungsleitfaden': f'{LF}/',
	'jahresplan': '/schulen/jahresplan/',
	'mobilitatsbildung': '/schulen/mobilitaetsbildung/',
	'mobilitätsbildung': '/schulen/mobilitaetsbildung/',
	'vemb': '/schulen/mobilitaetsbildung-im-kontext/',
	'unterricht-and-aktionen': '/bausteine/',
	'unterricht&aktionen': '/bausteine/',
	'datenschutzerklarung': '/datenschutz/',
	'datenschutzerklärung': '/datenschutz/',
	'kindgerechteinfrastruktur': '/grundlagen/kindgerechte-infrastruktur/',
	'kindlicheentwicklung': '/grundlagen/kindliche-entwicklung/',
	'mobilitatvomkindherdenken': '/grundlagen/mobilitaet-vom-kind-her-denken/',
	'mobilitätvomkindherdenken': '/grundlagen/mobilitaet-vom-kind-her-denken/',
	'risikoohnerisikokompetenz': '/grundlagen/risiko-ohne-risikokompetenz/',
	'wennkinderihrenschulwegverlieren': '/grundlagen/wenn-kinder-ihren-schulweg-verlieren/',
	'kommunikation': '/kommunen/kommunikation/',
	'kommunikationsdesign-quellen': '/kommunen/kommunikation/quellen/',
	'kommunikationskonzept': '/kommunen/kommunikation/praxisleitfaden/',
	'kommunikationswerkzeuge': '/kommunen/kommunikation/werkzeuge/',
	'mobilitaetsentscheidungen': '/kommunen/kommunikation/mobilitaetsentscheidungen/',
	'mobilitaetsentscheidungen/verhaltenspsychologische-grundlagen-warum-eltern-so-handeln-wie-sie-handeln': '/kommunen/kommunikation/verhaltenspsychologie/',
	'verhaltenspsychologie': '/kommunen/kommunikation/verhaltenspsychologie/',
	'konzept-schulischen-mobilitatsmanagements': '/kommunen/konzept/',
	'konzept-schulischen-mobilitatsmanagements/eltern-gewinnen': '/kommunen/konzept/eltern-gewinnen/',
	'konzept-schulischen-mobilitatsmanagements/evaluation': '/kommunen/evaluation/',
	'konzept-schulischen-mobilitatsmanagements/gute-mobilitatsangebote-schaffen': '/kommunen/konzept/gute-mobilitaetsangebote-schaffen/',
	'konzept-schulischen-mobilitatsmanagements/kinder-und-jugendliche-empowern': '/kommunen/konzept/kinder-und-jugendliche-empowern/',
	'konzept-schulischen-mobilitatsmanagements/kinder-und-jugendliche-empowern/forderung-von-mobilitatskompetenz-wissen-konnen-haltung': '/kommunen/konzept/kinder-und-jugendliche-empowern/foerderung-von-mobilitaetskompetenz-wissen-koennen-haltung/',
	'konzept-schulischen-mobilitatsmanagements/management': '/kommunen/konzept/management/',
	'konzept-schulischen-mobilitatsmanagements/sichere-infrastruktur-schaffen': '/kommunen/konzept/sichere-infrastruktur-schaffen/',
	'konzept-schulischen-mobilitatsmanagements/umsetzung': '/kommunen/konzept/umsetzung/',
	'evaluation/berichterstattung-in-lokalen-medien': '/kommunen/evaluation/berichterstattung-in-lokalen-medien/',
	'evaluation': '/kommunen/evaluation/',
	'personas/kommunikationsmatrix-schulisches-mobilitatsmanagement': '/kommunen/kommunikation/matrix/',
	'personas': '/kommunen/rollen/',
	'uebermich': '/ueber-mich/',
	'uebermich/radverkehrskonzept-fur-hagen': '/ueber-mich/radverkehrskonzept-fuer-hagen/',
	'uebermich/schulisches-mobilitatsmanagement-in-gutersloh': '/ueber-mich/schulisches-mobilitaetsmanagement-in-guetersloh/',
	'uebermich/so-lauft-das': '/ueber-mich/so-laeuft-das/',
}
# Unterseiten alter Notion-Tabellen (nach den Einzelregeln geprüft)
MUSTER = [
	('evaluation/berichterstattung-in-lokalen-medien/.+', '/kommunen/evaluation/berichterstattung-in-lokalen-medien/'),
	('evaluation/.+', '/kommunen/evaluation/'),
	('personas/kommunikationsmatrix-schulisches-mobilitatsmanagement/.+', '/kommunen/kommunikation/matrix/'),
	('personas/.+', '/kommunen/rollen/'),
	('uebermich/.+', '/ueber-mich/'),
]

def regel(alt):
	return '^' + re.escape(alt).replace('\\/', '/').replace('\\-', '-') + '/?$'

def htaccess():
	z = [
		'# Erzeugt von scripts/weiterleitungen.py – nicht von Hand bearbeiten',
		'Options -Indexes',
		'ErrorDocument 404 /404.html',
		'',
		'<IfModule mod_rewrite.c>',
		'RewriteEngine On',
		'',
		'# www → ohne www, http → https',
		'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
		'RewriteRule ^(.*)$ https://%1/$1 [R=301,L]',
		'RewriteCond %{HTTPS} !=on',
		'RewriteCond %{HTTP:X-Forwarded-Proto} !https',
		'RewriteRule ^(.*)$ https://%{HTTP_HOST}/$1 [R=301,L]',
		'',
		'# Alte Adressen der bisherigen Website (bullet.so/Notion)',
	]
	for alt, neu in sorted(EINZELN.items(), key=lambda x: -len(x[0])):
		z.append(f'RewriteRule {regel(alt)} {neu} [R=301,L,NC]')
	z.append('')
	z.append('# Unterseiten alter Notion-Tabellen')
	for alt, neu in MUSTER:
		z.append(f'RewriteRule ^{alt}/?$ {neu} [R=301,L,NC]')
	z += ['</IfModule>', '', '# Caching für Schriften, Bilder, CSS/JS (Dateinamen mit Hash)',
		'<IfModule mod_expires.c>', 'ExpiresActive On',
		'ExpiresByType text/css "access plus 1 year"', 'ExpiresByType application/javascript "access plus 1 year"',
		'ExpiresByType font/woff2 "access plus 1 year"', 'ExpiresByType image/svg+xml "access plus 1 month"',
		'ExpiresByType image/webp "access plus 1 month"', 'ExpiresByType text/html "access plus 0 seconds"',
		'</IfModule>', '<IfModule mod_deflate.c>',
		'AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml',
		'</IfModule>', '']
	Path(__file__).resolve().parent.parent.joinpath('public/.htaccess').write_text('\n'.join(z))

def ziel(pfad):
	"""Simuliert die Regeln für einen Pfad wie /alt/ → neues Ziel (für die Prüfung)."""
	p = pfad.strip('/')
	if p == '':
		return '/'
	for alt, neu in sorted(EINZELN.items(), key=lambda x: -len(x[0])):
		if re.fullmatch(re.escape(alt), p, re.I):
			return neu
	for alt, neu in MUSTER:
		if re.fullmatch(alt, p, re.I):
			return neu
	return '/' + p + '/'

if __name__ == '__main__':
	htaccess()
	print('public/.htaccess geschrieben:', len(EINZELN), 'Einzelregeln,', len(MUSTER), 'Muster')
