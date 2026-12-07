/**
 * Fiche startup : contrat de `startups.json` (vantage-content, écrit par
 * `remember-startups.mjs`). Un champ à `null` = information non sûre ou introuvable :
 * l'app affiche « Non renseigné ». La confiance interne n'est jamais publiée.
 */
export type LastRound = {
  round: string | null;
  amount: string | null;
  /** AAAA-MM */
  date: string | null;
  lead: string | null;
};

export type StartupProfile = {
  name: string;
  country: string | null;
  founded: number | null;
  sector: string | null;
  stage: string | null;
  lastRound: LastRound | null;
  /** Page entreprise LinkedIn vérifiée par la routine, sinon null. */
  linkedin: string | null;
  /** AAAA-MM-JJ, absent sur une fiche provisoire construite depuis l'édition. */
  updatedAt?: string;
};

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function parseProfiles(data: unknown): StartupProfile[] | null {
  const list = (data as { startups?: unknown })?.startups;
  if (!Array.isArray(list)) return null;
  const out: StartupProfile[] = [];
  for (const raw of list) {
    const r = raw as Record<string, unknown>;
    const name = str(r?.name);
    if (!name) continue;
    const lr = r.lastRound as Record<string, unknown> | null | undefined;
    out.push({
      name,
      country: str(r.country),
      founded: typeof r.founded === 'number' ? r.founded : null,
      sector: str(r.sector),
      stage: str(r.stage),
      lastRound:
        lr && typeof lr === 'object'
          ? { round: str(lr.round), amount: str(lr.amount), date: str(lr.date), lead: str(lr.lead) }
          : null,
      linkedin: /^https:\/\/(www\.)?linkedin\.com\/company\//i.test(String(r.linkedin ?? '')) ? String(r.linkedin) : null,
      updatedAt: str(r.updatedAt) ?? undefined,
    });
  }
  return out;
}

/** Clé de recherche : minuscules, sans accents. */
export function profileKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[àâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[îï]/g, 'i')
    .replace(/[ôö]/g, 'o')
    .replace(/[ûüù]/g, 'u')
    .replace(/ç/g, 'c')
    .trim();
}
