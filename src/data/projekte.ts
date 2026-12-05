/**
 * Referenzprojekte von Elkmann Mobilitätskonzepte für die Seite „Über mich“.
 * Quelle: Airtable „EM Projektsteckbriefe“ (Stand 12/2026), Texte für die Karten gekürzt.
 * Git ist die Quelle der Wahrheit – neue Projekte hier eintragen.
 */
export type Gruppe = 'smm' | 'weitere';

export interface Projekt {
	titel: string;
	jahr: number;
	auftraggeber: string;
	handlungsfeld: string;
	gruppe: Gruppe;
	kurz: string;
	/** Partnerbüro, falls gemeinsam bearbeitet */
	kooperation?: string;
	/** Detailseite, falls vorhanden */
	href?: string;
	/** Bild unter /medien/projekte/ (optional) */
	bild?: string;
}

export const projekte: Projekt[] = [
	{ titel: 'SMM für Lünener Grundschulen', jahr: 2026, auftraggeber: 'Stadt Lünen', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kooperation: 'krauses Projektdesign', kurz: 'Einführung schulischen Mobilitätsmanagements an vier Lünener Grundschulen.' },
	{ titel: '„So läuft das!“ an sieben Dortmunder Grundschulen', jahr: 2025, auftraggeber: 'Stadt Dortmund', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Schulmobilitätskonzept für sieben Grundschulen und Einführung schulischen Mobilitätsmanagements nach dem Programm „So läuft das!“.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Hilchenbach', jahr: 2025, auftraggeber: 'Stadt Hilchenbach', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Aufbau und Einführung schulischen Mobilitätsmanagements an drei Grundschulen und zwei weiterführenden Schulen.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Marienheide', jahr: 2025, auftraggeber: 'Gemeinde Marienheide', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Aufbau und Einführung schulischen Mobilitätsmanagements an zwei Grundschulen und einer weiterführenden Schule.' },
	{ titel: 'Schulmobilitätskonzept Einhard-Gymnasium Aachen', jahr: 2025, auftraggeber: 'Stadt Aachen', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kooperation: 'Verkehrskonzept', kurz: 'Einführung schulischen Mobilitätsmanagements mit zielgruppenspezifischen Planungswerkstätten.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Brühl', jahr: 2024, auftraggeber: 'Stadt Brühl', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Aufbau und Einführung schulischen Mobilitätsmanagements an sechs Grundschulen.' },
	{ titel: 'Schulmobilitätskonzept Schloß Neuhaus, Paderborn', jahr: 2024, auftraggeber: 'Stadt Paderborn', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Konzept für vier Schulen, abgestimmt mit dem gleichzeitig entstehenden Stadtteilentwicklungskonzept.' },
	{ titel: '„So läuft das weiter!“ an sieben weiterführenden Schulen', jahr: 2023, auftraggeber: 'Stadt Dortmund', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kooperation: 'Planersocietät', kurz: 'Schulmobilitätskonzept für sieben weiterführende Schulen und Einführung schulischen Mobilitätsmanagements.' },
	{ titel: '„So läuft das!“ an sechs Dortmunder Grundschulen', jahr: 2021, auftraggeber: 'Stadt Dortmund', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kooperation: 'Verkehrskonzept', kurz: 'Schulmobilitätskonzepte und Einführung schulischen Mobilitätsmanagements nach dem Programm „So läuft das!“.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Remscheid', jahr: 2021, auftraggeber: 'Stadt Remscheid', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Aufbau und Einführung schulischen Mobilitätsmanagements an allen Remscheider Grundschulen (24 Standorte).' },
	{ titel: 'Kommunales Schulmobilitätskonzept Bielefeld', jahr: 2021, auftraggeber: 'Stadt Bielefeld', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kooperation: 'Michael Thull', kurz: 'Gesamtstädtisches Mobilitätsmanagement für Schulen: Aufbau- und Ablauforganisation, beispielhafte Standortanalysen, Beteiligung der Akteure.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Gütersloh', jahr: 2021, auftraggeber: 'Stadt Gütersloh', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Aufbau und Einführung schulischen Mobilitätsmanagements an sechs Gütersloher Grundschulen.' },
	{ titel: 'Schulmobilitätskonzept Schule am Lousberg, Aachen', jahr: 2020, auftraggeber: 'Stadt Aachen', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Schulmobilitätskonzept für die Grundschule am Lousberg.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Paderborn', jahr: 2020, auftraggeber: 'Erzbistum Paderborn', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Konzept für sichere, eigenständige Schulwege im Zentrum Paderborns rund um den Neubau der St.-Michael-Grundschule.' },
	{ titel: 'Schulisches Mobilitätsmanagement in Werther (Westf.)', jahr: 2019, auftraggeber: 'Stadt Werther (Westf.)', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kurz: 'Mobilitätsmanagement an der Grundschule Werther-Langenheide, mit einem neuen Schulwegplan für Familien.' },
	{ titel: '„Lass(t) uns laufen“ im Kreis Gütersloh', jahr: 2018, auftraggeber: 'Kreis Gütersloh', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', kooperation: 'Verkehrskonzept', href: '/ueber-mich/schulisches-mobilitaetsmanagement-in-guetersloh/', kurz: 'Pilotprojekt an fünf Grundschulen gegen Elterntaxis: Haltezonen im erweiterten Schulumfeld und Verkehrszähmer-Programm im Unterricht.' },
	{ titel: '„So läuft das!“ an der Ostenberg-Grundschule', jahr: 2017, auftraggeber: 'Ostenberg-Grundschule Dortmund', handlungsfeld: 'Schulmobilitätskonzept', gruppe: 'smm', href: '/ueber-mich/so-laeuft-das/', kurz: 'Schulmobilitätskonzept und Einführung schulischen Mobilitätsmanagements nach dem Programm „So läuft das!“.' },

	{ titel: 'Verkehrskonzept Neubau Kitas in Bielefeld', jahr: 2025, auftraggeber: 'Stadt Bielefeld', handlungsfeld: 'Verkehrskonzept Kitas', gruppe: 'weitere', kooperation: 'krauses Projektdesign', kurz: 'Mobilitätskonzept für vier neue Kitas: sichere Wege, Beteiligung und ein verträglicher Bring- und Abholverkehr.' },
	{ titel: 'Fahrradstraße Goldäckerstraße, Leinfelden-Echterdingen', jahr: 2025, auftraggeber: 'Stadt Leinfelden-Echterdingen', handlungsfeld: 'Verkehrsversuch', gruppe: 'weitere', kurz: 'Einjähriger Verkehrsversuch zur Fahrradstraße mit Verkehrserhebungen und Kampagne.' },
	{ titel: 'Verkehrsversuch Münsterstraße Lünen', jahr: 2024, auftraggeber: 'Stadt Lünen', handlungsfeld: 'Verkehrsversuch', gruppe: 'weitere', kurz: 'Modalfilter zur Verkehrsberuhigung mit Erhebungen und Beteiligung – nach positivem Ergebnis verstetigt.' },
	{ titel: 'Fußverkehrscheck in Gladbeck', jahr: 2024, auftraggeber: 'Stadt Gladbeck', handlungsfeld: 'Fußverkehrscheck', gruppe: 'weitere', kooperation: 'krauses Projektdesign', kurz: 'Fußverkehrscheck mit dem Beirat Nahmobilität für die Belange zu Fuß Gehender und mobilitätseingeschränkter Menschen.' },
	{ titel: 'Verkehrsversuch Ravensberger Straße, Werther', jahr: 2023, auftraggeber: 'Stadt Werther (Westf.)', handlungsfeld: 'Verkehrsversuch', gruppe: 'weitere', kurz: 'Einjähriger Verkehrsversuch auf der zentralen Geschäftsstraße mit umfangreicher Bürger:innenbeteiligung.' },
	{ titel: 'Fußgängerzone Wanne-Eickel', jahr: 2022, auftraggeber: 'Stadt Herne', handlungsfeld: 'Verkehrsversuch', gruppe: 'weitere', kurz: 'Einjährige Öffnung der Fußgängerzone für den Radverkehr, mit Erhebungen und Aktionen für ein rücksichtsvolles Miteinander.' },
	{ titel: 'Mobilitätslabor 2020', jahr: 2021, auftraggeber: 'ISOE – Institut für sozial-ökologische Forschung', handlungsfeld: 'Mobilitätsberatung', gruppe: 'weitere', kurz: 'Individuelle Mobilitätsberatungen für Dortmunder:innen als Vorbereitung auf mehrere Wochen ohne eigenes Auto.' },
	{ titel: 'Kirchliches Mobilitätsmanagement', jahr: 2019, auftraggeber: 'Kirchenkreis Bochum', handlungsfeld: 'Mobilitätsmanagement', gruppe: 'weitere', kurz: 'Wie kirchliches Leben so organisiert werden kann, dass Wege kürzer, gebündelt und umweltfreundlich werden.' },
	{ titel: 'Radverkehrskonzept für Hagen', jahr: 2018, auftraggeber: 'Stadt Hagen', handlungsfeld: 'Radverkehrskonzept', gruppe: 'weitere', kooperation: 'Planersocietät', href: '/ueber-mich/radverkehrskonzept-fuer-hagen/', kurz: 'Mitarbeit am Radverkehrskonzept und an der Beteiligung von Bürger:innen sowie Fachgruppen.' },
	{ titel: 'Radverkehrskonzept Metropole Ruhr', jahr: 2018, auftraggeber: 'Regionalverband Ruhr (RVR)', handlungsfeld: 'Radverkehrskonzept', gruppe: 'weitere', kooperation: 'Planersocietät', kurz: 'Planung von rund 470 km Alltagsradwegen im östlichen Ruhrgebiet, Öffentlichkeitsarbeit und Potenzialermittlung.' },
	{ titel: 'Urban Game für die Stiftung Zollverein', jahr: 2018, auftraggeber: 'Stiftung Zollverein', handlungsfeld: 'Urban Game', gruppe: 'weitere', kooperation: 'Die Urbanisten e.V.', kurz: 'Konzeption und Dokumentation eines Spiels, mit dem Kinder und Jugendliche ihre Stadtteile neu entdecken.' },
];
