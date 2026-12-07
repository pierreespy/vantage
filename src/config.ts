/**
 * App configuration.
 *
 * The app is fully native. Its daily content lives in a single JSON file hosted at
 * a fixed URL (e.g. GitHub Pages). Each morning the generation task publishes a new
 * `edition.json` shaped like `Edition` (see src/content/types.ts), and the app
 * downloads it on launch / pull-to-refresh. If it can't be reached, the app falls
 * back to the last cached edition, then to the bundled sample.
 *
 * Change this one value to point the app at your published edition.
 *   Expected: https://<user>.github.io/<repo>/edition.json
 *
 * Until that file exists, the app simply runs on the bundled sample edition.
 */
export const config = {
  /** URL of the daily edition JSON. */
  contentUrl: 'https://pierreespy.github.io/vantage-content/edition.json',
  /** Daily edition per coverage theme (Réglages / Journal switch). MedTech is the
   *  historical `contentUrl`; Biotech and Digital Health are sibling files produced by the same routine. */
  editionUrls: {
    medtech: 'https://pierreespy.github.io/vantage-content/edition.json',
    biotech: 'https://pierreespy.github.io/vantage-content/edition-biotech.json',
    digitalhealth: 'https://pierreespy.github.io/vantage-content/edition-digitalhealth.json',
  },
  /** URL of the per-startup news JSON (sibling of contentUrl). */
  newsUrl: 'https://pierreespy.github.io/vantage-content/startup-news.json',
  /** URL of the growing glossary JSON (sibling of contentUrl): every past "mot du
   *  jour" with its full explainer. Accumulated by the generation task. */
  wordsUrl: 'https://pierreespy.github.io/vantage-content/words.json',
  /** URL of the startup-profile base (sibling of contentUrl): one card per startup seen
   *  in the journal or followed (country, founded, sector, stage, last round). Written by
   *  `remember-startups.mjs` in vantage-content; EN sibling `startups.en.json`. */
  profilesUrl: 'https://pierreespy.github.io/vantage-content/startups.json',
  /** URL of the daily access-code manifest (sibling of contentUrl). Gates the
   *  extended favorites tier; see src/content/accessTypes.ts. */
  accessUrl: 'https://pierreespy.github.io/vantage-content/access.json',
  /** URL of the scored MedTech leads JSON (sibling of contentUrl), produced by
   *  the deterministic signal pipeline (`backend/signals/` in vantage-content).
   *  Contract: src/content/leadTypes.ts. No screen consumes it yet — it is the
   *  published output of the pipeline and the input the morning routine reads. */
  leadsUrl: 'https://pierreespy.github.io/vantage-content/medtech-leads.json',
  /** Where users are sent to request the day's access code (LinkedIn).
   *  - `contactLinkedInApp`: deep link opened when the LinkedIn app is installed
   *    (user is already signed in there — no login wall).
   *  - `contactLinkedInUrl`: https profile (universal link), used as the fallback. */
  contactLinkedInApp: 'linkedin://in/pierre-espy',
  contactLinkedInUrl: 'https://www.linkedin.com/in/pierre-espy',
} as const;
