/**
 * In-app primer for morning notifications.
 *
 * Shown once, AFTER the user's first read (not cold on launch) — see
 * src/state/notifications.tsx. Explains, in the FT/Bloomberg editorial voice, that
 * the app can send one punchy notification each morning about the day's lead story.
 * « Activer » triggers the OS permission dialog; « Plus tard » keeps the app silent.
 *
 * Priming with our own modal first (rather than firing the iOS dialog cold) protects
 * the opt-in rate: an iOS permission refusal is near-permanent.
 */
import { useSettings } from '@/state/settings';
import { noticeStyles } from './Editorial';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '@/state/notifications';
import { hapticSuccess } from '@/lib/haptics';
import { colors, border, glass, layout } from '@/theme';
import { fonts } from '@/fonts';
import { FadeInView } from '@/components/FadeInView';
import { PressableScale } from '@/components/PressableScale';

export function NotifPrimerModal() {
  const { t } = useSettings();
  const insets = useSafeAreaInsets();
  const { primerVisible, grant, decline } = useNotifications();

  const onActivate = () => {
    // Optimistic « ok » tap; the OS dialog decides the rest.
    hapticSuccess();
    grant();
  };

  return (
    <Modal visible={primerVisible} transparent animationType="fade" onRequestClose={decline}>
      <View style={styles.scrim}>
        {/* La carte monte depuis le bas en même temps que le voile apparaît. */}
        <FadeInView delay={40} distance={22} style={[styles.card, { marginBottom: insets.bottom + 24 }]}>
          <Text style={styles.eyebrow}>{t.notif.eyebrow}</Text>
          <Text style={styles.title}>{t.notif.title}</Text>

          <Text style={styles.body}>
            {t.notif.body1a}
            <Text style={styles.em}>{t.notif.body1em}</Text>
            {t.notif.body1b}
          </Text>
          <Text style={styles.body}>
            {t.notif.body2}
          </Text>

          <View style={styles.actions}>
            <PressableScale
              onPress={decline}
              style={[styles.btn, styles.btnGhost]}
              activeScale={0.95}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, styles.btnGhostText]}>{t.common.later}</Text>
            </PressableScale>
            <PressableScale
              onPress={onActivate}
              style={[styles.btn, styles.btnSolid]}
              activeScale={0.95}
              haptic={false}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, styles.btnSolidText]}>{t.common.enable}</Text>
            </PressableScale>
          </View>
        </FadeInView>
      </View>
    </Modal>
  );
}

const styles = noticeStyles;
