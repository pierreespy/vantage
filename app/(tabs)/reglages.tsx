/**
 * Réglages tab — langue de l'interface, rappel du matin, haptique, confidentialité.
 *
 * Pilote les providers existants (SettingsProvider, NotificationsProvider,
 * FavoritesSyncProvider) sans dupliquer leur état.
 */
import React from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { useSettings } from '@/state/settings';
import { useNotifications } from '@/state/notifications';
import { useFavoritesSync } from '@/state/favoritesSync';
import { LANGUAGES } from '@/i18n/strings';
import { PressableScale } from '@/components/PressableScale';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { hapticTap, hapticWarning } from '@/lib/haptics';
import { colors, border, layout, space, type as typeScale } from '@/theme';
import { DoubleRule, SectionRule } from '@/components/Editorial';
import { fonts } from '@/fonts';

export default function ReglagesScreen() {
  const insets = useSafeAreaInsets();
  const { t, language, setLanguage, haptics, setHaptics } = useSettings();
  const notif = useNotifications();
  const sync = useFavoritesSync();
  const s = t.settings;

  const confirmReset = () => {
    hapticWarning();
    Alert.alert(s.resetConfirmTitle, s.resetConfirmBody, [
      { text: s.cancel, style: 'cancel' },
      { text: s.confirm, style: 'destructive', onPress: () => void sync.reset() },
    ]);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.h1}>{s.title}</Text>
        <DoubleRule style={{ marginTop: space.m }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Section title={s.sectionTheme} hint={s.themeHint}>
          <ThemeSwitch stretch />
        </Section>

        <Section title={s.sectionLanguage} hint={s.languageHint}>
          <View style={styles.segment}>
            {LANGUAGES.map(({ code, label }) => {
              const active = code === language;
              return (
                <PressableScale
                  key={code}
                  onPress={() => {
                    if (active) return;
                    hapticTap();
                    setLanguage(code);
                  }}
                  style={styles.segmentItem}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
                  <View style={[styles.segmentMark, active && styles.segmentMarkActive]} />
                </PressableScale>
              );
            })}
          </View>
        </Section>

        <Section title={s.sectionNotifications}>
          <ToggleRow
            label={s.morningReminder}
            hint={notif.consent === 'declined' ? `${s.morningReminderHint} ${s.notifDeniedHint}` : s.morningReminderHint}
            value={notif.consent === 'granted'}
            onChange={(on) => (on ? void notif.grant() : notif.decline())}
          />
        </Section>

        <Section title={s.sectionExperience}>
          <ToggleRow label={s.haptics} hint={s.hapticsHint} value={haptics} onChange={setHaptics} />
        </Section>

        <Section title={s.sectionPrivacy}>
          <ToggleRow
            label={s.favSync}
            hint={s.favSyncHint}
            value={sync.consent === 'granted'}
            onChange={(on) => (on ? sync.grant() : sync.decline())}
          />
          <PressableScale onPress={confirmReset} style={styles.dangerBtn} accessibilityRole="button">
            <Text style={styles.dangerText}>{s.resetFavorites}</Text>
          </PressableScale>
        </Section>

        <Section title={s.sectionAbout}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>{s.version}</Text>
            <Text style={styles.mono}>{Constants.expoConfig?.version ?? '—'}</Text>
          </View>
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <SectionRule label={title} style={styles.sectionHead} />
      <View style={styles.body}>{children}</View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          hapticTap();
          onChange(v);
        }}
        trackColor={{ true: colors.accent, false: border.firm }}
        thumbColor={colors.paper}
        ios_backgroundColor={border.firm}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: { paddingHorizontal: space.page, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },
  h1: { fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 40, color: colors.ink, letterSpacing: -0.3 },
  scroll: { paddingHorizontal: space.page, paddingBottom: 132, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },

  section: { marginTop: space.xxl },
  sectionHead: { marginBottom: space.m },
  body: { gap: space.l },
  hint: { fontFamily: fonts.serifItalic, fontSize: 14, lineHeight: 20, color: colors.ink60, marginTop: space.s },

  row: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  rowLabel: { fontFamily: fonts.serifSemi, fontSize: 18, lineHeight: 23, color: colors.ink },
  rowHint: { fontFamily: fonts.serif, fontSize: 14, lineHeight: 20, color: colors.ink60, marginTop: space.xxs },
  mono: { marginLeft: 'auto', fontFamily: fonts.serif, fontSize: 16, color: colors.ink60, fontVariant: ['tabular-nums', 'lining-nums'] },

  // langue : mêmes rubriques soulignées que le sélecteur de thème
  segment: { flexDirection: 'row', gap: space.xxl },
  segmentItem: { paddingTop: space.xs, alignItems: 'center' },
  segmentText: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink50,
  },
  segmentTextActive: { color: colors.ink },
  segmentMark: { height: 1.5, alignSelf: 'stretch', marginTop: space.xs + 1 },
  segmentMarkActive: { backgroundColor: colors.accent },

  dangerBtn: { paddingVertical: space.xs, alignSelf: 'flex-start' },
  dangerText: { fontFamily: fonts.serifSemi, fontSize: 16, color: colors.claret, textDecorationLine: 'underline' },
});
