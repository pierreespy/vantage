/**
 * Barre d'onglets « pied de page de journal ».
 *
 * Posée à plat en bas d'écran (fond papier dépoli, filet encre au-dessus), quatre
 * rubriques en capitales espacées, sans pictogrammes. L'onglet actif passe à l'encre et
 * reçoit un filet pétrole au ras du filet supérieur, qui se déploie depuis le centre
 * (scaleX, driver natif). Rendu via le slot `tabBar` d'expo-router.
 *
 * L'onglet s'enfonce légèrement sous le doigt ; un retour haptique de sélection
 * accompagne chaque vrai changement d'onglet, jamais quand on retape l'onglet ouvert.
 * (Nom de fichier conservé pour ne pas casser les imports.)
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { colors, glass, layout, rule, space, type as typeScale } from '../theme';
import { fonts } from '../fonts';
import { duration, easing } from '../lib/motion';
import { hapticTap } from '../lib/haptics';
import { useSettings } from '../state/settings';
import type { Strings } from '../i18n/strings';

const TABS: Record<string, { label: keyof Strings['tabs'] }> = {
  index: { label: 'journal' },
  favoris: { label: 'favoris' },
  'mot-du-jour': { label: 'motDuJour' },
  reglages: { label: 'reglages' },
};

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useSettings();
  const bottom = Math.max(insets.bottom, space.s);

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <BlurView intensity={24} tint="light">
        <View style={[styles.bar, { paddingBottom: bottom }]}>
          <View style={styles.row}>
          {state.routes.map((route, index) => {
            const tab = TABS[route.name];
            if (!tab) return null;
            const def = { label: t.tabs[tab.label] };
            const focused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                // Sélection : une seule impulsion, au moment du vrai changement d'onglet.
                hapticTap();
                navigation.navigate(route.name);
              }
            };

            return <Tab key={route.key} def={def} focused={focused} onPress={onPress} />;
          })}
          </View>
        </View>
      </BlurView>
    </View>
  );
}

/**
 * Un onglet : pilule d'activation animée + enfoncement au toucher.
 *
 * `active` (0 → 1) pilote à la fois l'opacité et l'échelle du fond pétrole ; `press`
 * pilote l'enfoncement. Les deux tournent en driver natif.
 */
function Tab({
  def,
  focused,
  onPress,
}: {
  def: { label: string };
  focused: boolean;
  onPress: () => void;
}) {
  const active = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(active, {
      toValue: focused ? 1 : 0,
      duration: focused ? 260 : 180,
      easing: easing.out,
      useNativeDriver: true,
    }).start();
  }, [focused, active]);

  const to = (toValue: number, ms: number) =>
    Animated.timing(press, { toValue, duration: ms, easing: easing.inOut, useNativeDriver: true }).start();

  return (
    <Animated.View style={[styles.tabWrap, { transform: [{ scale: press }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => to(0.96, duration.press)}
        onPressOut={() => to(1, duration.release)}
        accessibilityRole="button"
        accessibilityState={focused ? { selected: true } : {}}
        accessibilityLabel={def.label}
        style={styles.tab}
      >
        {/* filet pétrole de l'onglet actif : se déploie depuis le centre */}
        <Animated.View
          pointerEvents="none"
          style={[styles.mark, { opacity: active, transform: [{ scaleX: active }] }]}
        />
        <Text style={[styles.label, { color: focused ? colors.ink : colors.ink50 }]} numberOfLines={1} adjustsFontSizeToFit>
          {def.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  /** Rangée d'onglets : alignée sur la colonne de lecture sur iPad. */
  row: { flexDirection: 'row', width: '100%', maxWidth: layout.readingWidth, alignSelf: 'center' },
  bar: {
    backgroundColor: glass.panel,
    borderTopWidth: rule.thin,
    borderTopColor: rule.ink,
    paddingHorizontal: space.s,
  },
  tabWrap: { flex: 1 },
  tab: { alignItems: 'center', justifyContent: 'center', minHeight: 48, paddingHorizontal: space.xs },
  mark: {
    position: 'absolute',
    top: -1,
    left: space.m,
    right: space.m,
    height: 2,
    backgroundColor: colors.accent,
  },
  label: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
});
