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
import { DoubleRule, SectionRule } from './Editorial';
import type { FitItem, StartupProfile } from '@/content/profileTypes';
import { colors, border, glass, layout, rule, space, type as typeScale } from '@/theme';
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
      <Text style={styles.fitSub}>{title}</Text>
      {hint ? <Text style={styles.fitHint}>{hint}</Text> : null}
      {items.length === 0 ? (
        <Text style={[styles.fitWhy, styles.unknown]}>{empty}</Text>
      ) : (
        items.map((f, i) => (
          <View key={f.fund} style={[styles.fitRow, i > 0 && styles.fitRowRuled]}>
            <Text style={styles.fitRank}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <View style={styles.fitLine}>
                <Text style={styles.fitFund} numberOfLines={2}>
                  {f.fund}
                  {f.vehicle ? <Text style={styles.fitVehicle}>{` · ${f.vehicle}`}</Text> : null}
                </Text>
                <Text style={styles.fitScore}>{f.score}</Text>
              </View>
              <View style={styles.fitBarTrack}>
                <View style={[styles.fitBarFill, { width: `${f.score}%` }]} />
              </View>
              {f.invested ? <Text style={styles.investedText}>{t.profile.fitInvested}</Text> : null}
              {f.why ? <Text style={styles.fitWhy}>{f.why}</Text> : null}
              {f.competitors.length > 0 ? (
                <Text style={[styles.fitWhy, { color: colors.claret, fontFamily: fonts.serif }]}>
                  {t.profile.fitCompetitors(f.competitors.join(', '))}
                </Text>
              ) : null}
            </View>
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
            <Text style={styles.kicker}>{t.profile.kicker}</Text>
            <PressableScale onPress={close} haptic={false} accessibilityRole="button" hitSlop={10}>
              <Text style={styles.close}>{t.common.close}</Text>
            </PressableScale>
          </View>
          <Text style={styles.name}>{shown?.name}</Text>
          {shown && (shown.sector || shown.country) ? (
            <Text style={styles.sub}>{[shown.sector, shown.country].filter(Boolean).join(' · ')}</Text>
          ) : null}
          <DoubleRule style={styles.double} />
          <ScrollView style={{ maxHeight: 560 }} showsVerticalScrollIndicator={false}>
          {rows.map(([label, value], i) => (
            <View key={label} style={styles.row}>
              <Text style={styles.label} numberOfLines={1}>{label}</Text>
              <View style={styles.leader} />
              <Text style={[styles.value, !value && styles.unknown]}>{value ?? t.profile.unknown}</Text>
            </View>
          ))}
          <View style={styles.row}>
            <Text style={styles.label}>{t.profile.linkedin}</Text>
            <View style={styles.leader} />
            {shown?.linkedin ? (
              <PressableScale
                onPress={() => {
                  if (shown.linkedin) openLinkedInCompany(shown.linkedin);
                }}
                activeScale={0.92}
                accessibilityRole="link"
                accessibilityLabel={t.profile.openLinkedinLabel(shown.name)}
                hitSlop={8}
              >
                <Text style={styles.liText}>{t.profile.openLinkedin} ↗</Text>
              </PressableScale>
            ) : (
              <Text style={[styles.value, styles.unknown]}>{t.profile.unknown}</Text>
            )}
          </View>
          <SectionRule label={t.profile.fitTitle} style={styles.fitHead} />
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
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingHorizontal: space.xxl,
    paddingBottom: space.section,
  },
  grabZone: { alignSelf: 'stretch', alignItems: 'center', paddingTop: space.m, paddingBottom: space.l },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: border.firm },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  kicker: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.accent,
  },
  name: { fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 38, color: colors.ink, letterSpacing: -0.4, marginTop: space.s },
  sub: { fontFamily: fonts.serifItalic, fontSize: 16, color: colors.ink60, marginTop: space.xxs },
  double: { marginTop: space.l, marginBottom: space.s },
  close: { fontFamily: fonts.serif, fontSize: 15, color: colors.ink60 },
  row: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: space.s },
  leader: {
    flex: 1,
    minWidth: space.l,
    marginHorizontal: space.s,
    borderBottomWidth: 1,
    borderStyle: 'dotted',
    borderColor: rule.dotted,
    transform: [{ translateY: -3 }],
  },
  label: {
    fontFamily: fonts.archivoSemi,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing + 0.4,
    textTransform: 'uppercase',
    color: colors.ink60,
  },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.serif, fontSize: 16, color: colors.ink, fontVariant: ['lining-nums'] },
  unknown: { fontFamily: fonts.serifItalic, color: colors.ink50 },
  liText: { fontFamily: fonts.serifSemi, fontSize: 16, color: colors.accent },
  fitHead: { marginTop: space.xxl, marginBottom: space.xs },
  fitBlock: { paddingTop: space.l },
  fitSub: { fontFamily: fonts.serifBold, fontSize: 18, color: colors.ink },
  fitHint: { fontFamily: fonts.serifItalic, fontSize: 14, color: colors.ink50, marginTop: space.xxs },
  fitRow: { flexDirection: 'row', gap: space.m, paddingVertical: space.m },
  fitRowRuled: { borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  fitRank: { width: 16, paddingTop: 2, fontFamily: fonts.serif, fontSize: 14, lineHeight: 21, color: colors.ink40, fontVariant: ['tabular-nums'] },
  fitLine: { flexDirection: 'row', alignItems: 'baseline', gap: space.m },
  fitFund: { flex: 1, fontFamily: fonts.serifSemi, fontSize: 17, lineHeight: 21, color: colors.ink },
  fitVehicle: { fontFamily: fonts.serif, color: colors.ink60 },
  investedText: { fontFamily: fonts.serifItalic, fontSize: 14, color: colors.ink, marginTop: space.xs + 2 },
  fitScore: { fontFamily: fonts.serifBold, fontSize: 20, color: colors.accent, fontVariant: ['tabular-nums', 'lining-nums'] },
  fitBarTrack: { height: 1, backgroundColor: rule.hair, marginTop: space.s },
  fitBarFill: { height: 2, marginTop: -0.5, backgroundColor: colors.accent },
  fitWhy: { fontFamily: fonts.serifItalic, fontSize: 14, color: colors.ink70, marginTop: space.s, lineHeight: 20 },
  updated: { fontFamily: fonts.serifItalic, fontSize: 13, color: colors.ink50, marginTop: space.l },
});
