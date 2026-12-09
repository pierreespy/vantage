/**
 * Font registration + semantic aliases.
 *
 * Une seule famille : **Source Serif 4**, pour tout, des titres aux plus petites
 * mentions. Les libellés (rubriques, métadonnées, boutons) sont composés dans la même
 * serif, en capitales espacées : c'est l'usage de la presse imprimée, plus naturel que
 * l'ancien couple Archivo (sans-serif) + IBM Plex Mono (machine à écrire).
 *
 * Les alias historiques `archivo*` et `mono*` sont conservés pour ne pas réécrire chaque
 * écran : ils pointent désormais sur les graisses de la serif (libellés → semi-gras/gras,
 * données → regular/semi-gras, avec chiffres tabulaires là où il faut aligner).
 */
import { useFonts } from 'expo-font';

const serif = 'SourceSerif4_400Regular';
const serifSemi = 'SourceSerif4_600SemiBold';
const serifBold = 'SourceSerif4_700Bold';

/** Semantic names → registered family strings used across the app. */
export const fonts = {
  serif,
  serifSemi,
  serifBold,
  serifItalic: 'SourceSerif4_400Regular_Italic',

  /** Libellés en capitales (rubriques, boutons, onglets). */
  archivo: serif,
  archivoMed: serifSemi,
  archivoSemi: serifSemi,
  archivoBold: serifBold,

  /** Petites données (dates, métadonnées, montants). */
  mono: serif,
  monoMed: serifSemi,
  monoSemi: serifBold,
} as const;

/** Loads the weights we use. Returns `[loaded, error]`. */
export function useAppFonts() {
  return useFonts({
    SourceSerif4_400Regular: require('@expo-google-fonts/source-serif-4/400Regular/SourceSerif4_400Regular.ttf'),
    SourceSerif4_600SemiBold: require('@expo-google-fonts/source-serif-4/600SemiBold/SourceSerif4_600SemiBold.ttf'),
    SourceSerif4_700Bold: require('@expo-google-fonts/source-serif-4/700Bold/SourceSerif4_700Bold.ttf'),
    SourceSerif4_400Regular_Italic: require('@expo-google-fonts/source-serif-4/400Regular_Italic/SourceSerif4_400Regular_Italic.ttf'),
  });
}
