/**
 * Briques de mise en page « quotidien classique » : intertitre entre filets, double
 * filet, ligne de métadonnées et ligne d'actions d'un article.
 *
 * Principe : on sépare par des filets et par l'espace, jamais par des boîtes. Les
 * actions (fiche, partage, suivi) sont des mots en petites capitales sous l'article, pas
 * des pictogrammes collés au titre : le titre garde toute la largeur de la colonne.
 */
import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSettings } from '@/state/settings';
import { isEarlySignal, type SignalType } from '@/content/signalTypes';
import { ShareButton } from './ShareButton';
import { ProfileButton } from './StartupProfileSheet';
import { FavoriteStar } from './FavoriteStar';
import { colors, rule, space, type as typeScale } from '@/theme';
import { fonts } from '@/fonts';

/** Intertitre centré entre deux filets : « —— L'AVANCÉE DU JOUR —— ». */
export function SectionRule({ label, color = colors.ink, style }: { label: string; color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]} accessibilityRole="header">
      <View style={styles.sectionLine} />
      <Text style={[styles.sectionLabel, { color }]}>{label}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

/** Double filet (épais + fin), signature de la manchette. */
export function DoubleRule({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <View style={{ height: rule.heavy, backgroundColor: rule.ink }} />
      <View style={{ height: 2 }} />
      <View style={{ height: rule.thin, backgroundColor: rule.ink }} />
    </View>
  );
}

/** Ligne de métadonnées : éléments séparés par « · », en mono capitales. */
export function Meta({ parts, style }: { parts: (string | undefined | null | false)[]; style?: StyleProp<TextStyle> }) {
  const text = parts.filter(Boolean).join('  ·  ');
  if (!text) return null;
  return <Text style={[styles.meta, style]} numberOfLines={2}>{text}</Text>;
}

/** Ligne de métadonnées d'un article : TYPE DE SIGNAL (pétrole si précoce) · société ·
 *  lieu · secteur · IA (claret), sur une seule ligne de texte qui se compose d'un bloc. */
export function MetaLine({ signal, parts, ai, style }: { signal?: SignalType; parts: (string | undefined | null | false)[]; ai?: boolean; style?: StyleProp<TextStyle> }) {
  const { t } = useSettings();
  const rest = parts.filter(Boolean).join('  ·  ');
  return (
    <Text style={[styles.meta, style]}>
      {signal ? (
        <Text style={[styles.metaSignal, { color: isEarlySignal(signal) ? colors.accent : colors.ink50 }]}>
          {t.signals[signal]}{rest ? '  ·  ' : ''}
        </Text>
      ) : null}
      {rest}
      {ai ? <Text style={styles.metaAi} accessibilityLabel={t.common.aiLabel}>{'  ·  '}{t.common.ai}</Text> : null}
    </Text>
  );
}

/** Libellé de rubrique en petites capitales (kicker). */
export function Kicker({ children, color = colors.claret, style }: { children: React.ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.kicker, { color }, style]}>{children}</Text>;
}

/** Ligne d'actions sous un article : signature à gauche, Fiche · Partager · ★ Suivre à droite. */
export function ArticleActions({
  company,
  byline,
  followed,
  onFav,
  onProfile,
  onShare,
  shareDisabled,
  ruled = true,
}: {
  company: string;
  byline?: string;
  followed: boolean;
  onFav: () => boolean;
  onProfile: () => void;
  onShare: () => void;
  shareDisabled?: boolean;
  /** Filet fin au-dessus de la ligne (la une) ; sans filet dans les brèves. */
  ruled?: boolean;
}) {
  const { t } = useSettings();
  return (
    <View style={[styles.actions, ruled && styles.actionsRuled]}>
      <Text style={styles.byline} numberOfLines={1}>{byline ?? ''}</Text>
      <ProfileButton name={company} onPress={onProfile} text={t.journal.profile} textStyle={styles.action} />
      <ShareButton onPress={onShare} disabled={shareDisabled} textStyle={styles.action} />
      <FavoriteStar
        followed={followed}
        onToggle={onFav}
        style={styles.star}
        caption={followed ? t.journal.following : t.journal.follow}
        captionStyle={styles.action}
        label={t.common.addToFavorites}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  sectionLine: { flex: 1, height: rule.thin, backgroundColor: rule.ink },
  sectionLabel: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    textAlign: 'center',
    flexShrink: 1,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink60,
  },
  metaSignal: { fontFamily: fonts.monoMed },
  metaAi: { fontFamily: fonts.monoMed, color: colors.claret },
  kicker: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.l, marginTop: space.s },
  actionsRuled: { borderTopWidth: rule.hairWidth, borderTopColor: rule.hair, marginTop: space.l, paddingTop: space.xs },
  byline: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink50,
  },
  action: {
    fontFamily: fonts.monoMed,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink60,
  },
  star: { fontSize: 12, lineHeight: 14 },
});

/** Styles partagés des avis en bas d'écran (consentement favoris, rappel du matin) :
 *  une feuille posée sur le bord, filet épais en tête, action principale en aplat encre
 *  à angles vifs, action secondaire en simple lien. */
export const noticeStyles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(24,22,20,0.42)', justifyContent: 'flex-end', alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: colors.paper,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingHorizontal: space.xxl,
    paddingTop: space.xxl,
    paddingBottom: space.section,
  },
  eyebrow: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.accent,
    paddingTop: space.m,
    borderTopWidth: rule.heavy,
    borderTopColor: rule.ink,
    marginBottom: space.s,
  },
  title: { fontFamily: fonts.serifBold, fontSize: 26, lineHeight: 31, color: colors.ink, letterSpacing: -0.3, marginBottom: space.m },
  body: { fontFamily: fonts.serif, ...typeScale.body, color: colors.ink80, marginBottom: space.m },
  em: { fontFamily: fonts.serifBold, color: colors.ink },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: space.xxl, marginTop: space.s },
  btn: { paddingVertical: space.m, paddingHorizontal: space.xl, borderRadius: 2 },
  btnGhost: { paddingHorizontal: 0 },
  btnSolid: { backgroundColor: colors.ink },
  btnText: { fontFamily: fonts.serifSemi, fontSize: 16 },
  btnGhostText: { color: colors.ink60 },
  btnSolidText: { color: colors.paper },
});
