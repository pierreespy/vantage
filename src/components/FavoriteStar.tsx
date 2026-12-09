/**
 * FavoriteStar — l'étoile ★ des favoris, animée.
 *
 * Au tap : l'étoile fait un « pop » (elle grossit puis revient) et change de couleur.
 * L'animation ne joue que si l'action a réellement abouti — `onToggle` renvoie `false`
 * quand l'ajout est refusé (maximum atteint), auquel cas l'étoile *tremble* brièvement
 * pour matérialiser le refus. Les retours haptiques correspondants (succès / erreur)
 * sont émis ici, une bonne fois pour toutes.
 */
import { useSettings } from '@/state/settings';
import React, { useCallback, useRef } from 'react';
import { Animated, Pressable, StyleProp, Text, TextStyle, View } from 'react-native';
import { colors, border } from '@/theme';
import { duration, easing } from '@/lib/motion';
import { hapticError, hapticSuccess } from '@/lib/haptics';

export function FavoriteStar({
  followed,
  onToggle,
  style,
  label,
  caption,
  captionStyle,
}: {
  followed: boolean;
  /** Bascule le favori ; renvoie `false` si l'action a été refusée. */
  onToggle: () => boolean;
  style?: StyleProp<TextStyle>;
  label?: string;
  /** Mot affiché à droite de l'étoile (« Suivre » / « Suivi »), dans la ligne d'actions. */
  caption?: string;
  captionStyle?: StyleProp<TextStyle>;
}) {
  const { t } = useSettings();
  const scale = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;

  const pop = useCallback(() => {
    scale.setValue(1);
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.45, duration: 110, easing: easing.out, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
    ]).start();
  }, [scale]);

  const refuse = useCallback(() => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: duration.press, useNativeDriver: true }),
    ]).start();
  }, [shake]);

  const onPress = () => {
    if (onToggle()) {
      hapticSuccess();
      pop();
    } else {
      hapticError();
      refuse();
    }
  };

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? t.common.favorite} accessibilityState={{ selected: followed }} hitSlop={8}>
      <View style={caption ? { flexDirection: 'row', alignItems: 'baseline', gap: 4 } : undefined}>
      <Animated.Text
        style={[
          style,
          { color: followed ? colors.accent : border.starIdle },
          {
            transform: [
              { scale },
              { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-4, 4] }) },
            ],
          },
        ]}
      >
        ★
      </Animated.Text>
      {caption ? (
        <Text style={[captionStyle, followed && { color: colors.accent }]}>{caption}</Text>
      ) : null}
      </View>
    </Pressable>
  );
}
