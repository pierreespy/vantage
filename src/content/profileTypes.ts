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

/** Un fonds du Fit fonds : gestionnaire, meilleur véhicule, score 0-100, justification. */
export type FitItem = {
  fund: string;
  vehicle: string | null;
  score: number;
  /** Le fonds a déjà investi dans la startup. */
  invested: boolean;
  /** Participations du fonds qui concurrencent la startup (elles ont fait baisser le score). */
  competitors: string[];
  why: string | null;
};
/** `today` : le fonds peut investir maintenant ; `watch` : bonne thèse mais trop tôt. */
export type Fit = { today: FitItem[]; watch: FitItem[] };

export type StartupProfile = {
  name: string;
  country: string | null;
  founded: number | null;
  sector: string | null;
  stage: string | null;
  lastRound: LastRound | null;
  /** Page entreprise LinkedIn vérifiée par la routine, sinon null. */
  linkedin: string | null;
  /** Fit fonds calculé par la routine, null tant qu'il n'existe pas. */
  fit: Fit | null;
  /** AAAA-MM-JJ, absent sur une fiche provisoire construite depuis l'édition. */
  updatedAt?: string;
};

function parseFitList(v: unknown): FitItem[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => x as Record<string, unknown>)
    .filter((x) => typeof x?.fund === 'string' && typeof x.score === 'number')
    .map((x) => ({
      fund: x.fund as string,
      vehicle: typeof x.vehicle === 'string' ? x.vehicle : null,
      invested: x.invested === true,
      competitors: Array.isArray(x.competitors)
        ? (x.competitors as unknown[]).filter((c): c is string => typeof c === 'string').slice(0, 3)
        : [],
      score: Math.max(0, Math.min(100, Math.round(x.score as number))),
      why: typeof x.why === 'string' ? x.why : null,
    }))
    .slice(0, 10);
}

function parseFit(v: unknown): Fit | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  return { today: parseFitList(o.today), watch: parseFitList(o.watch) };
}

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
      fit: parseFit(r.fit),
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
