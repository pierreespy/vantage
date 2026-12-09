/**
 * SignalBadge — dit QUEL GENRE de signal est une actu (Réglementaire, Clinique, Brevet,
 * Partenariat, Dirigeant… mais aussi Levée / M&A).
 *
 * Rendu éditorial : un simple mot en capitales espacées, sans pastille ni cadre, posé en
 * tête de la ligne de métadonnées. Les signaux précoces (le cœur de l'app) prennent le
 * pétrole ; levées et M&A (signaux tardifs) restent en gris.
 */
import { useSettings } from '@/state/settings';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { isEarlySignal, type SignalType } from '@/content/signalTypes';
import { colors, type as typeScale } from '@/theme';
import { fonts } from '@/fonts';

export function SignalBadge({ type }: { type: SignalType }) {
  const { t } = useSettings();
  const early = isEarlySignal(type);
  return <Text style={[styles.text, { color: early ? colors.accent : colors.ink50 }]}>{t.signals[type]}</Text>;
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
  },
});
