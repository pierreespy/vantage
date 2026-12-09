/**
 * StartupProfileSheet : la fiche d'une startup, en feuille du bas.
 * Champs fixes à gauche (pays, création, secteur, stade, dernier tour), valeur à droite,
 * ou « Non renseigné » quand la routine n'a pas d'information sûre.
 * Rendue une seule fois par <ProfilesProvider>.
 */
import React, { useEffect, useState } from 'react';
import { Animated, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSettings } from '@/state/settings';
import { useSheetDrag } from '@/lib/useSheetDrag';
import { hapticLight, hapticTap } from '@/lib/haptics';
import { PressableScale } from './PressableScale';
import type { FitItem, StartupProfile } from '@/content/profileTypes';
import { colors, border, glass, layout } from '@/theme';
import { fonts } from '@/fonts';

/** Bouton « i » posé à côté de l'étoile des favoris. */
export function ProfileButton({
  name,
  onPress,
  size = 18,
  text,
  textStyle,
}: {
  name: string;
  onPress: () => void;
  size?: number;
  /** Variante « texte » (ligne d'actions du Journal) : affiche ce mot au lieu du « i ». */
  text?: string;
  textStyle?: import('react-native').StyleProp<import('react-native').TextStyle>;
}) {
  const { t } = useSettings();
  return (
    <PressableScale
      onPress={() => {
        hapticLight();
        onPress();
      }}
      haptic={false}
      activeScale={0.85}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t.profile.open(name)}
      style={text ? { paddingVertical: 6 } : { padding: 2 }}
    >
      {text ? <Text style={textStyle}>{text}</Text> : (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colors.accent} strokeWidth={2}>
        <Circle cx={12} cy={12} r={10} />
        <Path d="M12 11v6" strokeLinecap="round" />
        <Circle cx={12} cy={7.5} r={0.6} fill={colors.accent} />
      </Svg>)}
    </PressableScale>
  );
}

/** Ouvre la page entreprise : d'abord dans l'app LinkedIn (linkedin://company/<slug>,
 *  schéma déjà déclaré dans app.json), sinon le lien https (universal link, puis Safari). */
async function openLinkedInCompany(url: string) {
  const slug = url.match(/linkedin\.com\/company\/([^/?#]+)/i)?.[1];
  if (slug) {
    try {
      await Linking.openURL(`linkedin://company/${slug}`);
      return;
    } catch {
      // app absente
    }
  }
  Linking.openURL(url).catch(() => {});
}

function FitList({ title, hint, items, empty }: { title: string; hint?: string; items: FitItem[]; empty: string }) {
  const { t } = useSettings();
  return (
    <View style={styles.fitBlock}>
      <Text style={styles.label}>{title}</Text>
      {hint ? <Text style={styles.fitHint}>{hint}</Text> : null}
      {items.length === 0 ? (
        <Text style={[styles.fitWhy, styles.unknown]}>{empty}</Text>
      ) : (
        items.map((f) => (
          <View key={f.fund} style={styles.fitRow}>
            <View style={styles.fitLine}>
              <Text style={styles.fitFund} numberOfLines={2}>
                {f.fund}
                {f.vehicle ? <Text style={styles.fitVehicle}>{` · ${f.vehicle}`}</Text> : null}
              </Text>
              <Text style={styles.fitScore}>{f.score} %</Text>
            </View>
            {f.invested ? (
              <View style={styles.investedBadge}>
                <Text style={styles.investedText}>{t.profile.fitInvested}</Text>
              </View>
            ) : null}
            <View style={styles.fitBarTrack}>
              <View style={[styles.fitBarFill, { width: `${f.score}%` }]} />
            </View>
            {f.why ? <Text style={styles.fitWhy}>{f.why}</Text> : null}
            {f.competitors.length > 0 ? (
              <Text style={[styles.fitWhy, { color: colors.claret }]}>
                {t.profile.fitCompetitors(f.competitors.join(', '))}
              </Text>
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}

function formatRound(r: StartupProfile['lastRound'], led: (l: string) => string): string | null {
  if (!r) return null;
  const date = r.date && /^\d{4}-\d{2}/.test(r.date) ? `${r.date.slice(5, 7)}/${r.date.slice(0, 4)}` : null;
  const parts = [r.round, r.amount, date, r.lead ? led(r.lead) : null].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

export function StartupProfileSheet({ profile, onClose }: { profile: StartupProfile | null; onClose: () => void }) {
  const { t } = useSettings();
  const visible = profile !== null;
  // Garde la dernière fiche affichée pendant l'animation de fermeture.
  const [shown, setShown] = useState<StartupProfile | null>(profile);
  useEffect(() => {
    if (profile) setShown(profile);
  }, [profile]);
  const { translateY, panHandlers } = useSheetDrag(visible, onClose);

  const close = () => {
    hapticTap();
    onClose();
  };

  const rows: [string, string | null][] = shown
    ? [
        [t.profile.country, shown.country],
        [t.profile.founded, shown.founded ? String(shown.founded) : null],
        [t.profile.sector, shown.sector],
        [t.profile.stage, shown.stage],
        [t.profile.lastRound, formatRound(shown.lastRound, t.profile.led)],
      ]
    : [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={t.common.close} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View {...panHandlers} style={styles.grabZone}>
            <View style={styles.grabber} />
          </View>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>{t.profile.kicker}</Text>
              <Text style={styles.name}>{shown?.name}</Text>
            </View>
            <PressableScale onPress={close} haptic={false} accessibilityRole="button">
              <Text style={styles.close}>{t.common.close}</Text>
            </PressableScale>
          </View>
          <ScrollView style={{ maxHeight: 560 }} showsVerticalScrollIndicator={false}>
          {rows.map(([label, value], i) => (
            <View key={label} style={[styles.row, i > 0 && styles.rowDivided]}>
              <Text style={styles.label}>{label}</Text>
              <Text style={[styles.value, !value && styles.unknown]}>{value ?? t.profile.unknown}</Text>
            </View>
          ))}
          <View style={[styles.row, styles.rowDivided, { alignItems: 'center' }]}>
            <Text style={styles.label}>{t.profile.linkedin}</Text>
            {shown?.linkedin ? (
              <PressableScale
                onPress={() => {
                  if (shown.linkedin) openLinkedInCompany(shown.linkedin);
                }}
                activeScale={0.92}
                accessibilityRole="link"
                accessibilityLabel={t.profile.openLinkedinLabel(shown.name)}
                style={styles.liPill}
              >
                <Text style={styles.liText}>in  {t.profile.openLinkedin}</Text>
              </PressableScale>
            ) : (
              <Text style={[styles.value, styles.unknown]}>{t.profile.unknown}</Text>
            )}
          </View>
          <View style={styles.fitHead}>
            <Text style={styles.fitTitle}>{t.profile.fitTitle}</Text>
          </View>
          {shown?.fit ? (
            <>
              <FitList title={t.profile.fitToday} items={shown.fit.today} empty={t.profile.fitNone} />
              <FitList
                title={t.profile.fitWatch}
                hint={t.profile.fitWatchHint}
                items={shown.fit.watch}
                empty={t.profile.fitNone}
              />
            </>
          ) : (
            <Text style={[styles.value, styles.unknown, { textAlign: 'left' }]}>{t.profile.unknown}</Text>
          )}
          {shown?.updatedAt ? <Text style={styles.updated}>{t.profile.updated(shown.updatedAt)}</Text> : null}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: glass.scrim, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: layout.maxSheetWidth,
    backgroundColor: colors.paper,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  grabZone: { alignSelf: 'stretch', alignItems: 'center', paddingTop: 14, paddingBottom: 18 },
  grabber: { width: 38, height: 5, borderRadius: 3, backgroundColor: border.firm },
  head: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  kicker: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.accent,
    marginBottom: 4,
  },
  name: { fontFamily: fonts.serifBold, fontSize: 24, color: colors.ink, letterSpacing: -0.2 },
  close: { fontFamily: fonts.archivoSemi, fontSize: 13, color: colors.ink60, paddingTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 11 },
  rowDivided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: border.divider },
  label: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.ink60,
    paddingTop: 2,
  },
  value: { flex: 1, textAlign: 'right', fontFamily: fonts.serif, fontSize: 15, color: colors.ink },
  unknown: { fontFamily: fonts.serifItalic, color: colors.ink50 },
  liPill: {
    borderWidth: 1,
    borderColor: border.accentStrong,
    backgroundColor: glass.accentFill,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  liText: {
    fontFamily: fonts.archivoBold,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.accent,
  },
  fitHead: { borderTopWidth: 2, borderTopColor: colors.ink, marginTop: 10, paddingTop: 12, marginBottom: 4 },
  fitTitle: { fontFamily: fonts.serifBold, fontSize: 18, color: colors.ink },
  fitBlock: { paddingTop: 10 },
  fitHint: { fontFamily: fonts.serifItalic, fontSize: 12, color: colors.ink50, marginTop: 2 },
  fitRow: { paddingVertical: 8 },
  fitLine: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  fitFund: { flex: 1, fontFamily: fonts.serifBold, fontSize: 15, color: colors.ink },
  fitVehicle: { fontFamily: fonts.serif, color: colors.ink60 },
  investedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.ink,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  investedText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.paper,
  },
  fitScore: { fontFamily: fonts.mono, fontSize: 13, color: colors.accent },
  fitBarTrack: { height: 3, backgroundColor: border.light, borderRadius: 2, marginTop: 6 },
  fitBarFill: { height: 3, backgroundColor: colors.accent, borderRadius: 2 },
  fitWhy: { fontFamily: fonts.serif, fontSize: 13, color: colors.ink70, marginTop: 5, lineHeight: 18 },
  updated: { fontFamily: fonts.serifItalic, fontSize: 12, color: colors.ink50, marginTop: 14 },
});
