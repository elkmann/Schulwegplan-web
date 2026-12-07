import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

/**
 * Content Collection „seiten“.
 *
 * Starlight verlangt technisch den Collection-Namen `docs` und den Ordner
 * `src/content/docs/` (fest im Paket verdrahtet). Inhaltlich ist das die
 * Collection „seiten“ aus PLAN.md – nur der Ordnername weicht ab.
 *
 * Starlight bringt `title` und `description` bereits mit; hier kommen die
 * Felder aus der Notion-Datenbank „Schulweg NAVI / Seiten“ dazu.
 */
export const bereiche = ['start', 'grundlagen', 'kommunen', 'schulen', 'eltern'] as const;
export const zugangsstufen = ['offen', 'basic', 'pro'] as const;

const seitenSchema = z.object({
	/** Bereich der Website, steuert Farbe und Seitenleiste. */
	bereich: z.enum(bereiche).default('start'),
	/** Reihenfolge innerhalb des Bereichs (Notion-Feld „Number“). Kleinere Zahl = weiter oben. */
	reihenfolge: z.number().int().default(100),
	/** Slug der Elternseite, z. B. `kommunen/kommunikation`. */
	parent: z.string().optional(),
	/** Zugangsstufe. Seiten mit `basic`/`pro` werden ab Phase 4 hinter die Bezahlschranke gelegt. */
	zugang: z.enum(zugangsstufen).default('offen'),
	tags: z.array(z.string()).default([]),
	/** Pfad zu einem Bild unter `public/medien/`, z. B. `/medien/grundlagen/titel.webp`. */
	bild: z.string().optional(),
	/** Alt-Text zum Bild (beschreibt, was zu sehen ist) */
	bildAlt: z.string().optional(),
	/** Datum der letzten inhaltlichen Änderung. */
	aktualisiert: z.coerce.date().optional(),
	/** Herkunft beim Notion-Import – für Nachimporte und 301-Weiterleitungen alter Pfade. */
	quelle: z
		.object({
			notionId: z.string(),
			alterPfad: z.string().optional(),
		})
		.optional(),
});

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({ extend: seitenSchema }),
	}),
	/** Texte der Oberfläche (`src/content/i18n/de.json`). Ohne sie zeigt die Suche englische Meldungen. */
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
