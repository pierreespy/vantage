/**
 * Sélecteur MedTech / Biotech / Digital Health — rubriques en capitales espacées, la
 * rubrique active soulignée d'un filet pétrole (comme les onglets d'un quotidien), sans
 * pilule. En-tête du Journal et Réglages. Change le thème de veille, donc l'édition
 * chargée par EditionProvider.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSettings } from '../state/settings';
import { THEMES } from '../i18n/strings';
import { PressableScale } from './PressableScale';
import { hapticTap } from '../lib/haptics';
import { colors, space, type as typeScale } from '../theme';
import { fonts } from '../fonts';

export function ThemeSwitch({ stretch = false }: { stretch?: boolean }) {
  const { theme, setTheme } = useSettings();
  return (
    <View style={[styles.wrap, stretch && styles.stretch]}>
      {THEMES.map(({ code, label }) => {
        const active = code === theme;
        return (
          <PressableScale
            key={code}
            haptic={false}
            onPress={() => {
              if (active) return;
              hapticTap();
              setTheme(code);
            }}
            style={styles.item}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
            <View style={[styles.underline, active && styles.underlineActive]} />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignSelf: 'center', gap: space.xxl },
  stretch: { alignSelf: 'flex-start' },
  item: { paddingTop: space.s, alignItems: 'center' },
  text: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink50,
  },
  textActive: { color: colors.ink },
  underline: { height: 1.5, alignSelf: 'stretch', marginTop: space.xs + 1, backgroundColor: 'transparent' },
  underlineActive: { backgroundColor: colors.accent },
});
