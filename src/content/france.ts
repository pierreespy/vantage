/**
 * France focus: the Journal shows the French European brèves in a dedicated « France »
 * section, above the European pillars. A brève is French when it carries `country: "FR"`;
 * legacy editions without `country` fall back to its `place` (city or "(France)").
 */
import type { Bref } from './types';

const FR_PLACE =
  /\bfrance\b|paris|lyon|marseille|toulouse|bordeaux|lille|nantes|strasbourg|montpellier|grenoble|rennes|nice|sophia|saclay|evry|évry|villejuif|clermont|dijon|tours|angers|brest|rouen|reims|nancy|metz|caen|limoges|poitiers|besançon|orléans|amiens|saint-étienne|le mans|cergy|boulogne|neuilly|issy/i;

export function isFrench(b: Pick<Bref, 'country' | 'place'>): boolean {
  if (b.country) return b.country.toUpperCase() === 'FR';
  return FR_PLACE.test(b.place ?? '');
}

/** Splits the European brèves into the French ones and the rest (order kept). */
export function splitFrance(brefs: Bref[]): { france: Bref[]; rest: Bref[] } {
  const france: Bref[] = [];
  const rest: Bref[] = [];
  for (const b of brefs) (isFrench(b) ? france : rest).push(b);
  return { france, rest };
}
