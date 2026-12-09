/**
 * Scrolling ticker (marquee) — the design's continuously-looping band of the day's
 * MedTech moves, set like a stock-quote strip on paper: pictogramme · COMPANY · value, the symbol telling
 * the kind of move (see TICKER_KINDS): ↑ levée, ⇄ M&A, ✓ réglementaire, ◆ avancée tech /
 * clinique, ✦ naissance. The row is duplicated and translated so the loop is seamless.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { TickerItem, TickerKind } from '@/content/types';
import { colors } from '@/theme';
import { fonts } from '@/fonts';

const PX_PER_SECOND = 34; // gentle, readable scroll speed

/** Symbol + colors per kind: `chip` on the ink pill, `legend` on paper. Display order. */
export const TICKER_KINDS: Record<
  TickerKind,
  { symbol: string; label: string; chip: string; legend: string }
> = {
  tech: { symbol: '◆', label: 'Avancée', chip: colors.tickerTech, legend: colors.claret },
  reg: { symbol: '✓', label: 'Réglementaire', chip: colors.tickerReg, legend: colors.accent },
  new: { symbol: '✦', label: 'Naissance', chip: colors.tickerNew, legend: colors.ink },
  lev: { symbol: '↑', label: 'Levée', chip: colors.tickerLev, legend: colors.levGreen },
  mna: { symbol: '⇄', label: 'M&A', chip: colors.tickerMna, legend: colors.mnaAmber },
};

/** Unknown kinds (a newer edition than the app) render as a levée rather than crash. */
export const tickerKind = (kind: string) => TICKER_KINDS[kind as TickerKind] ?? TICKER_KINDS.lev;

/**
 * Pictogrammes du bandeau, dessinés au trait (tracés d'après Lucide, licence ISC) :
 * microscope = avancée tech/clinique, bouclier coché = feu vert réglementaire,
 * pousse = naissance, courbe montante = levée, branches qui fusionnent = M&A.
 */
const ICONS: Record<TickerKind, React.ReactNode> = {
  tech: (
    <>
      <Path d="M6 18h8" /><Path d="M3 22h18" /><Path d="M14 22a7 7 0 1 0 0-14h-1" /><Path d="M9 14h2" />
      <Path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z" /><Path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3" />
    </>
  ),
  reg: (
    <>
      <Path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <Path d="m9 12 2 2 4-4" />
    </>
  ),
  new: (
    <>
      <Path d="M7 20h10" /><Path d="M10 20c5.5-2.5.8-6.4 3-10" />
      <Path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
      <Path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
    </>
  ),
  lev: (
    <>
      <Path d="M22 7 13.5 15.5 8.5 10.5 2 17" /><Path d="M16 7h6v6" />
    </>
  ),
  mna: (
    <>
      <Circle cx={18} cy={18} r={3} /><Circle cx={6} cy={6} r={3} /><Path d="M6 21V9a9 9 0 0 0 9 9" />
    </>
  ),
};

export function TickerIcon({ kind, size = 15, color }: { kind: string; size?: number; color?: string }) {
  const k = (kind in ICONS ? kind : 'lev') as TickerKind;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? TICKER_KINDS[k].legend} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[k]}
    </Svg>
  );
}

function Chip({ item }: { item: TickerItem }) {
  const k = tickerKind(item.kind);
  return (
    <View style={styles.chip} accessibilityLabel={`${k.label} : ${item.company} ${item.amount}`}>
      <View style={styles.icon}><TickerIcon kind={item.kind} /></View>
      <Text style={styles.chipText}>{item.company} </Text>
      <Text style={styles.chipAmount}>{item.amount}</Text>
    </View>
  );
}

export function Ticker({ items }: { items: TickerItem[] }) {
  const translate = useRef(new Animated.Value(0)).current;
  const [setWidth, setSetWidth] = useState(0);

  useEffect(() => {
    if (setWidth <= 0) return;
    translate.setValue(0);
    const duration = (setWidth / PX_PER_SECOND) * 1000;
    const anim = Animated.loop(
      Animated.timing(translate, {
        toValue: -setWidth,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [setWidth, translate]);

  return (
    <View style={styles.viewport}>
      <Animated.View style={[styles.track, { transform: [{ translateX: translate }] }]}>
        {/* first set — measured to drive the loop distance */}
        <View
          style={styles.set}
          onLayout={(e) => setSetWidth(e.nativeEvent.layout.width)}
        >
          {items.map((it, i) => (
            <Chip key={`a${i}`} item={it} />
          ))}
        </View>
        {/* duplicate set — fills the gap as the first scrolls away */}
        <View style={styles.set}>
          {items.map((it, i) => (
            <Chip key={`b${i}`} item={it} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { overflow: 'hidden' },
  track: { flexDirection: 'row' },
  set: { flexDirection: 'row' },
  // Bande de cotations sur papier : pas de pastilles, des valeurs séparées par l'espace.
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  icon: { marginRight: 6 },
  chipText: { fontFamily: fonts.serifSemi, fontSize: 12, letterSpacing: 0.6, color: colors.ink },
  chipAmount: { fontFamily: fonts.serifItalic, fontSize: 13, color: colors.accent },
  chipDelta: { fontFamily: fonts.mono, fontSize: 11 },
});
