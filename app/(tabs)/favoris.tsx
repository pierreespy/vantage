/**
 * Favoris tab — native. Implements the "Vantage Favoris restreint" Claude Design.
 *
 * One card per followed startup (star + name, sector + stage badge, remove ✕) with its
 * recent clickable news. A "+" opens the "Ajouter un favori" sheet. Sector chips filter.
 *
 * Tiers: a new install is "restricted" (1 favorite). The header banner + a locked
 * "upsell" card (stacked ghost slots showing the favorites still to unlock) both open the
 * unlock sheet; entering the day's code — obtained from the owner on LinkedIn — unlocks
 * the "extended" tier (up to 6) for good. Favorites are the shared, persisted state.
 */
import { useSettings } from '@/state/settings';
import type { Strings } from '@/i18n/strings';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { catalog, favSectors, startupByName, type Startup } from '@/data/favoris';
import {
  useFavorites,
  EXTENDED_LIMIT,
  type CustomStartup,
  type Tier,
} from '@/state/favorites';
import { useFavoritesSync } from '@/state/favoritesSync';
import { useEdition } from '@/content/EditionProvider';
import { useStartupNews } from '@/content/NewsProvider';
import { useAccess } from '@/content/AccessProvider';
import { config } from '@/config';
import { colors, border, glass, layout, rule, space, type as typeScale } from '@/theme';
import { fonts } from '@/fonts';
import { hapticError, hapticSuccess, hapticTap, hapticMedium } from '@/lib/haptics';
import { FadeInView } from '@/components/FadeInView';
import { PressableScale } from '@/components/PressableScale';
import { useSheetDrag } from '@/lib/useSheetDrag';
import { ProfileButton } from '@/components/StartupProfileSheet';
import { useProfiles } from '@/content/ProfilesProvider';
import { DoubleRule, Kicker, MetaLine } from '@/components/Editorial';

const openLink = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

/**
 * Open the "day's code" contact on LinkedIn, straight on the profile:
 *  1. the LinkedIn app deep link — tried directly (no `canOpenURL` probe, which returns
 *     false whenever the scheme isn't whitelisted, e.g. in Expo Go, and wrongly sent
 *     users to the App Store although the app was installed);
 *  2. otherwise the https profile: a universal link, so iOS still hands it to the app if
 *     installed, else Safari shows the profile.
 */
async function openContactLinkedIn() {
  try {
    await Linking.openURL(config.contactLinkedInApp);
    return;
  } catch {
    // app not installed → universal link
  }
  try {
    await Linking.openURL(config.contactLinkedInUrl);
  } catch {
    WebBrowser.openBrowserAsync(config.contactLinkedInUrl).catch(() => {});
  }
}

/** The message shown when an add is blocked by the cap — tier-aware. */
function limitReachedMessage(tier: Tier, limit: number, t: Strings): string {
  if (tier === 'restricted') return t.favoris.limitRestricted(EXTENDED_LIMIT);
  return t.favoris.limitExtended(limit);
}

/** Small vector padlock, tinted, drawn to match the design (no emoji). */
export default function FavorisScreen() {
  const insets = useSafeAreaInsets();
  const { followed, isFollowed, toggle, customStartups, addCustomStartup, limit, tier, unlockExtended } =
    useFavorites();
  const { consent, reset } = useFavoritesSync();
  const { stageOf, discoveredStartups } = useEdition();
  const access = useAccess();
  const { t } = useSettings();
  const f = t.favoris;

  // Reset the anonymous reporting: blank the shared doc, wipe local favorites + consent.
  const confirmReset = () => {
    Alert.alert(
      f.resetTitle,
      f.resetBody,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: f.reset,
          style: 'destructive',
          onPress: () => {
            void reset();
            hapticSuccess();
          },
        },
      ]
    );
  };

  const [sector, setSector] = useState<string>('Toutes');
  const [addOpen, setAddOpen] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [query, setQuery] = useState('');

  // Every followed startup gets a card, in the order it was added. Ones we have data
  // for show their sector/news; the stage badge is filled from seeded data or, if
  // absent, from what the journal has reported for that company (dynamic stage). A
  // startup the journal introduced (not in the catalog) borrows its sector from there.
  const cards = useMemo<Startup[]>(() => {
    return followed
      .map((name) => {
        const disc = discoveredStartups.find((d) => d.name === name);
        const base = startupByName(name) ?? { name, sector: disc?.sector ?? '', news: [] };
        return { ...base, stage: base.stage ?? disc?.stage ?? stageOf(name) };
      })
      .filter((s) => sector === 'Toutes' || s.sector === sector);
  }, [followed, sector, stageOf, discoveredStartups]);

  // How many more startups the extended tier would unlock (drives the upsell card).
  const remaining = Math.max(0, EXTENDED_LIMIT - followed.length);

  return (
    <View style={styles.root}>
      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.eyebrow}>
          {f.followedCount(followed.length, limit)}
        </Text>
        <View style={styles.titleRow}>
          <Text style={styles.h1}>{f.title}</Text>
          <View style={styles.titleActions}>
            {consent === 'granted' ? (
              <PressableScale
                onPress={confirmReset}
                style={styles.resetBtn}
                activeScale={0.93}
                accessibilityRole="button"
                accessibilityLabel={f.resetTitle}
              >
                <Text style={styles.resetText}>{f.reset}</Text>
              </PressableScale>
            ) : null}
            <PressableScale
              onPress={() => {
                // Ouverture d'une feuille : impulsion un cran au-dessus d'un simple tap.
                hapticMedium();
                setQuery('');
                setAddOpen(true);
              }}
              style={styles.addBtn}
              activeScale={0.94}
              haptic={false}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={f.add}
            >
              <Text style={styles.addText}>+ {f.addShort}</Text>
            </PressableScale>
          </View>
        </View>

        {/* sector filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {favSectors.map((s) => {
            const on = s === sector;
            return (
              <PressableScale
                key={s}
                onPress={() => {
                  if (!on) hapticTap();
                  setSector(s);
                }}
                style={styles.chip}
                activeScale={0.95}
                haptic={false}
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{f.sectors[s] ?? s}</Text>
                <View style={[styles.chipMark, on && styles.chipMarkOn]} />
              </PressableScale>
            );
          })}
        </ScrollView>
        <DoubleRule style={{ marginTop: space.xs }} />
      </View>

      {/* LIST */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {cards.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{f.emptyTitle}</Text>
            <Text style={styles.emptyList}>{f.empty(f.sectors[sector] ?? sector)}</Text>
          </View>
        ) : (
          cards.map((f, i) => (
            // La cascade rejoue quand le filtre secteur change : la liste se « recompose ».
            <FadeInView key={f.name} index={i} replayKey={sector}>
              <FavoriteCard startup={f} first={i === 0} />
            </FadeInView>
          ))
        )}

        {tier === 'restricted' && remaining > 0 ? (
          <UpsellLocked remaining={remaining} limit={limit} followed={followed.length} onPress={() => { hapticMedium(); setUnlockOpen(true); }} />
        ) : null}
      </ScrollView>

      {/* ADD SHEET */}
      <AddFavoriteSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        query={query}
        onQuery={setQuery}
        isFollowed={isFollowed}
        toggle={toggle}
        customStartups={customStartups}
        addCustomStartup={addCustomStartup}
        limit={limit}
        tier={tier}
      />

      {/* UNLOCK SHEET */}
      <UnlockSheet
        visible={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        verify={access.verify}
        ready={access.ready}
        onUnlocked={unlockExtended}
      />
    </View>
  );
}

function FavoriteCard({ startup, first }: { startup: Startup; first: boolean }) {
  const { newsFor } = useStartupNews();
  const { usesAI } = useEdition();
  const { toggle } = useFavorites();
  const { openProfile } = useProfiles();
  const { t } = useSettings();
  const ai = usesAI(startup.name);
  // Live per-startup news takes precedence; fall back to any seeded news for that
  // startup so a followed catalog entry still shows something until live news exists.
  const live = newsFor(startup.name);
  const news = live.length > 0 ? live : startup.news;

  const confirmRemove = () => {
    Alert.alert(t.favoris.removeTitle, t.favoris.removeBody(startup.name), [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.favoris.remove,
        style: 'destructive',
        onPress: () => {
          toggle(startup.name);
          // Le retrait a bien eu lieu : même signal « c'est fait » que dans le Journal.
          hapticSuccess();
        },
      },
    ]);
  };

  return (
    <View style={[styles.card, !first && styles.cardRuled]}>
      <View style={styles.nameRow}>
        <Text style={styles.name}>{startup.name}</Text>
        <ProfileButton name={startup.name} onPress={() => openProfile(startup.name)} text={t.journal.profile} textStyle={styles.cardAction} />
        <PressableScale
          onPress={confirmRemove}
          activeScale={0.9}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t.favoris.removeLabel(startup.name)}
        >
          <Text style={[styles.cardAction, { color: colors.accent }]}>★ {t.journal.following}</Text>
        </PressableScale>
      </View>

      <MetaLine
        parts={[startup.sector ? t.favoris.sectors[startup.sector] ?? startup.sector : null, startup.stage]}
        ai={ai}
        style={styles.metaRow}
      />

      {news.length === 0 ? (
        <Text style={styles.noNews}>{t.favoris.noNews}</Text>
      ) : (
        news.map((n, i) => (
          <PressableScale
            key={n.url + i}
            onPress={() => openLink(n.url)}
            style={[styles.newsItem, i > 0 && styles.newsItemDivided]}
            activeScale={0.99}
            accessibilityRole="link"
          >
            <Text style={styles.newsTitle}>{n.title}</Text>
            <MetaLine signal={n.signalType} parts={[n.source, n.date]} style={styles.newsMeta} />
          </PressableScale>
        ))
      )}
    </View>
  );
}

/** The locked "upsell" card: what the extended tier would unlock, with stacked ghost
 *  slots peeking out below. Tapping it opens the unlock sheet. Restricted tier only. */
function UpsellLocked({ remaining, limit, followed, onPress }: { remaining: number; limit: number; followed: number; onPress: () => void }) {
  const { t } = useSettings();
  return (
    <PressableScale
      onPress={onPress}
      style={styles.upsell}
      activeScale={0.99}
      haptic={false}
      accessibilityRole="button"
      accessibilityLabel={t.favoris.upsellLabel(remaining)}
    >
      <Kicker color={colors.ink60}>{t.favoris.tierTitle(limit)}  ·  {followed}/{limit}</Kicker>
      <Text style={styles.upsellTitle}>{t.favoris.upsellTitle(remaining)}</Text>
      <Text style={styles.upsellSub}>{t.favoris.tierSub(EXTENDED_LIMIT)}</Text>
      <Text style={styles.upsellCta}>{t.favoris.unlockCta} ›</Text>
    </PressableScale>
  );
}

function UnlockSheet({
  visible,
  onClose,
  verify,
  ready,
  onUnlocked,
}: {
  visible: boolean;
  onClose: () => void;
  verify: (input: string) => boolean;
  ready: boolean;
  onUnlocked: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { translateY, panHandlers } = useSheetDrag(visible, onClose);
  const [code, setCode] = useState('');
  const { t } = useSettings();
  const [error, setError] = useState<string | null>(null);
  // Secousse horizontale du champ quand le code est refusé — le geste « non » d'iOS.
  const shake = useRef(new Animated.Value(0)).current;

  const shakeField = () => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  // Reset the field each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setCode('');
      setError(null);
    }
  }, [visible]);

  const submit = () => {
    // Never grant the tier against the bundled demo manifest: require a live/cached
    // (real) code of the day. Keeps the public demo code from unlocking offline.
    if (!ready) {
      hapticError();
      shakeField();
      setError(t.favoris.codeOffline);
      return;
    }
    if (verify(code)) {
      hapticSuccess();
      onUnlocked();
      onClose();
      Alert.alert(
        t.favoris.unlockedTitle,
        t.favoris.unlockedBody(EXTENDED_LIMIT)
      );
      return;
    }
    hapticError();
    shakeField();
    setError(t.favoris.codeWrong);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.scrim}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t.common.close} />
        <Animated.View
          style={[styles.sheet, { paddingBottom: 28 + insets.bottom, transform: [{ translateY }] }]}
        >
          <View {...panHandlers} style={styles.grabZone}>
            <View style={styles.grabber} />
          </View>

          <Text style={styles.unlockTitle}>{t.favoris.extendedTitle}</Text>
          <Text style={styles.unlockCopy}>
            {t.favoris.extendedCopy(EXTENDED_LIMIT)}
          </Text>

          <PressableScale
            onPress={openContactLinkedIn}
            style={styles.linkedinBtn}
            activeScale={0.97}
            accessibilityRole="link"
          >
            <View style={styles.linkedinBadge}>
              <Text style={styles.linkedinBadgeText}>in</Text>
            </View>
            <Text style={styles.linkedinText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {t.favoris.contactLinkedIn}
            </Text>
          </PressableScale>

          <Text style={styles.codeLabel}>{t.favoris.code}</Text>
          <Animated.View
            style={{
              transform: [
                { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) },
              ],
            }}
          >
            <TextInput
              value={code}
              onChangeText={(v) => {
                setCode(v);
                if (error) setError(null);
              }}
              style={[styles.codeInput, error ? styles.codeInputError : null]}
              autoCorrect={false}
              autoCapitalize="none"
              autoFocus
              onSubmitEditing={submit}
              returnKeyType="done"
            />
          </Animated.View>

          {error ? (
            <View style={styles.errRow}>
              <View style={styles.errDot}>
                <Text style={styles.errDotText}>!</Text>
              </View>
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          <PressableScale
            onPress={submit}
            disabled={code.trim().length === 0}
            style={[styles.unlockBtn, code.trim().length === 0 && styles.unlockBtnDisabled]}
            activeScale={0.97}
            haptic={false}
            accessibilityRole="button"
          >
            <Text style={styles.unlockBtnText}>{t.favoris.unlock}</Text>
          </PressableScale>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function AddFavoriteSheet({
  visible,
  onClose,
  query,
  onQuery,
  isFollowed,
  toggle,
  customStartups,
  addCustomStartup,
  limit,
  tier,
}: {
  visible: boolean;
  onClose: () => void;
  query: string;
  onQuery: (v: string) => void;
  isFollowed: (name: string) => boolean;
  toggle: (name: string) => boolean;
  customStartups: CustomStartup[];
  addCustomStartup: (name: string) => boolean;
  limit: number;
  tier: Tier;
}) {
  const { translateY, panHandlers } = useSheetDrag(visible, onClose);
  const { discoveredStartups, usesAI } = useEdition();
  const { profiles } = useProfiles();
  const { t } = useSettings();
  const trimmed = query.trim();
  const q = trimmed.toLowerCase();

  // Searchable set = built-in catalog + startups the journal introduced (discovered) +
  // the user's manually-added startups. First writer wins per name, so the catalog's
  // data is authoritative; discoveries only ever add startups the catalog lacks. Each
  // entry carries its sector and funding stage when known.
  const allStartups = useMemo(() => {
    const byKey = new Map<string, { name: string; sector: string; stage?: string }>();
    const add = (c: { name: string; sector: string; stage?: string }) => {
      const key = c.name.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, { name: c.name, sector: c.sector, stage: c.stage });
    };
    for (const c of catalog) add(c);
    for (const c of discoveredStartups) add(c);
    // Base des fiches : toute société vue dans le Journal (tous thèmes) ou suivie.
    for (const p of profiles) add({ name: p.name, sector: p.sector ?? '', stage: p.stage ?? undefined });
    for (const c of customStartups) add(c);
    return Array.from(byKey.values());
  }, [customStartups, discoveredStartups, profiles]);

  const matches = useMemo(() => {
    const base = q
      ? allStartups.filter(
          (c) => c.name.toLowerCase().includes(q) || c.sector.toLowerCase().includes(q)
        )
      : allStartups;
    return [...base].sort((a, b) => a.name.localeCompare(b.name));
  }, [q, allStartups]);
  const results = matches.slice(0, 25);

  const listLabel = q ? t.favoris.results : t.favoris.suggestions;
  // Let the user add a startup they typed that isn't in the catalog — gated by a
  // confirmation so they verify the spelling first (avoids garbage entries).
  const exactExists = allStartups.some((c) => c.name.toLowerCase() === q);
  const canAddCustom = trimmed.length > 0 && !exactExists;

  const confirmAdd = () => {
    Alert.alert(
      t.favoris.checkNameTitle,
      t.favoris.checkNameBody(trimmed),
      [
        { text: t.favoris.fix, style: 'cancel' },
        {
          text: t.favoris.confirm,
          onPress: () => {
            if (!addCustomStartup(trimmed)) {
              hapticError();
              Alert.alert(t.favoris.limitTitle, limitReachedMessage(tier, limit, t));
            } else {
              hapticSuccess();
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.scrim}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Tap the dimmed area (behind the sheet) to close. The sheet is a sibling
            View on top, so taps inside it — and TextInput focus — are unaffected. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t.common.close} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View {...panHandlers} style={styles.grabZone}>
            <View style={styles.grabber} />
          </View>

          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{t.favoris.add}</Text>
            <PressableScale
              onPress={() => {
                hapticTap();
                onClose();
              }}
              haptic={false}
              accessibilityRole="button"
            >
              <Text style={styles.sheetClose}>{t.common.close}</Text>
            </PressableScale>
          </View>

          <View style={styles.searchBox}>
            <Text style={styles.searchGlyph}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={onQuery}
              placeholder={t.favoris.searchStartup}
              placeholderTextColor={colors.ink50}
              style={styles.searchInput}
              autoCorrect={false}
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.listLabel}>{listLabel}</Text>

          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 300 }}>
            {results.length === 0 && q.length > 0 ? (
              <Text style={styles.noResults}>{t.favoris.noStartup(query)}</Text>
            ) : null}

            {results.map((c, i) => {
              const on = isFollowed(c.name);
              return (
                // La liste se recompose à chaque frappe : la cascade rejoue avec `query`.
                <FadeInView key={c.name} index={i} replayKey={query} distance={8} style={styles.candRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.candName}>{c.name}</Text>
                    {c.sector || c.stage || usesAI(c.name) ? (
                      <View style={styles.candMeta}>
                        {c.sector ? <Text style={styles.candSector}>{t.favoris.sectors[c.sector] ?? c.sector}</Text> : null}
                        {c.stage ? (
                          <View style={styles.candStageBadge}>
                            <Text style={styles.candStageText}>{c.stage}</Text>
                          </View>
                        ) : null}
                        {usesAI(c.name) ? (
                          <View style={[styles.candStageBadge, styles.aiBadge]}>
                            <Text style={styles.candStageText}>{t.common.ai}</Text>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                  <PressableScale
                    onPress={() => {
                      if (!toggle(c.name)) {
                        hapticError();
                        Alert.alert(t.favoris.limitTitle, limitReachedMessage(tier, limit, t));
                      } else if (!on) {
                        hapticSuccess();
                      }
                    }}
                    style={[styles.followBtn, on ? styles.followBtnOn : styles.followBtnOff]}
                    activeScale={0.92}
                    haptic={false}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.followText, { color: on ? colors.accent : colors.ink }]}>
                      {on ? t.favoris.followed : t.favoris.follow}
                    </Text>
                  </PressableScale>
                </FadeInView>
              );
            })}

            {/* Manual add — for a real startup not yet in the catalogue. */}
            {canAddCustom ? (
              <View style={styles.addCustomRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.candName}>{t.favoris.addCustom(trimmed)}</Text>
                  <Text style={styles.addCustomHint}>{t.favoris.addCustomHint}</Text>
                </View>
                <PressableScale
                  onPress={confirmAdd}
                  style={[styles.followBtn, styles.followBtnOff]}
                  activeScale={0.92}
                  accessibilityRole="button"
                >
                  <Text style={[styles.followText, { color: colors.ink }]}>{t.favoris.verify}</Text>
                </PressableScale>
              </View>
            ) : null}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: { paddingHorizontal: space.page, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },
  eyebrow: { fontFamily: fonts.mono, fontSize: typeScale.meta.fontSize, letterSpacing: typeScale.meta.letterSpacing, textTransform: 'uppercase', color: colors.ink60, marginBottom: space.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  titleActions: { flexDirection: 'row', alignItems: 'baseline', gap: space.l, paddingBottom: space.s },
  h1: { fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 40, color: colors.ink, letterSpacing: -0.3 },
  resetBtn: { paddingVertical: space.xs },
  resetText: { fontFamily: fonts.serif, fontSize: 15, color: colors.claret },
  addBtn: { paddingVertical: space.xs },
  addText: { fontFamily: fonts.serifSemi, fontSize: 16, color: colors.accent },

  // filtres : rubriques soulignées, comme le sélecteur de thème
  chips: { gap: space.xl, paddingTop: space.s },
  chip: { paddingTop: space.xs, alignItems: 'center' },
  chipText: { fontFamily: fonts.archivoBold, fontSize: typeScale.label.fontSize, letterSpacing: typeScale.label.letterSpacing, textTransform: 'uppercase', color: colors.ink50 },
  chipTextOn: { color: colors.ink },
  chipMark: { height: 1.5, alignSelf: 'stretch', marginTop: space.xs + 1 },
  chipMarkOn: { backgroundColor: colors.accent },

  list: { paddingHorizontal: space.page, paddingTop: space.xxl, paddingBottom: 132, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },
  empty: { paddingVertical: space.section, alignItems: 'center', gap: space.s },
  emptyTitle: { fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 27, color: colors.ink, textAlign: 'center' },
  emptyList: { fontFamily: fonts.serifItalic, fontSize: 16, lineHeight: 23, color: colors.ink60, textAlign: 'center', maxWidth: 300 },

  // une entrée par startup suivie : pas de carte, un filet entre deux sociétés
  card: { backgroundColor: glass.cardFill, borderWidth: rule.hairWidth, borderColor: rule.hair, borderRadius: 10, padding: space.l, marginBottom: space.m },
  cardRuled: {},
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.l },
  name: { flex: 1, fontFamily: fonts.serifBold, fontSize: 26, lineHeight: 31, color: colors.ink, letterSpacing: -0.3 },
  cardAction: { fontFamily: fonts.archivoSemi, fontSize: typeScale.meta.fontSize, letterSpacing: typeScale.meta.letterSpacing + 0.4, textTransform: 'uppercase', color: colors.ink60 },
  metaRow: { marginTop: space.xs, marginBottom: space.s },
  noNews: { fontFamily: fonts.serifItalic, fontSize: 15, lineHeight: 21, color: colors.ink50, marginTop: space.s },
  newsItem: { paddingVertical: space.m },
  newsItemDivided: { borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  newsTitle: { fontFamily: fonts.serifSemi, ...typeScale.title, color: colors.ink },
  newsMeta: { marginTop: space.xs + 2 },

  // invitation à la version étendue : un encart sous filet épais, en fin de liste
  upsell: { borderTopWidth: rule.heavy, borderTopColor: rule.ink, paddingTop: space.m, marginTop: space.s, gap: space.xs },
  upsellTitle: { fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 27, color: colors.ink, marginTop: space.xs },
  upsellSub: { fontFamily: fonts.serifItalic, fontSize: 15, lineHeight: 21, color: colors.ink60 },
  upsellCta: { fontFamily: fonts.serifSemi, fontSize: 16, color: colors.accent, marginTop: space.s },

  // feuilles (débloquer, ajouter)
  scrim: { flex: 1, backgroundColor: glass.scrim, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: layout.maxSheetWidth, backgroundColor: colors.paper, borderTopLeftRadius: 12, borderTopRightRadius: 12, paddingHorizontal: space.xxl, paddingBottom: space.section },
  grabZone: { alignSelf: 'stretch', alignItems: 'center', paddingTop: space.m, paddingBottom: space.l },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: border.firm },

  unlockTitle: { fontFamily: fonts.serifBold, fontSize: 28, lineHeight: 33, color: colors.ink, letterSpacing: -0.3 },
  unlockCopy: { fontFamily: fonts.serif, ...typeScale.body, color: colors.ink80, marginTop: space.s, marginBottom: space.l },
  linkedinBtn: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderTopWidth: rule.hairWidth, borderBottomWidth: rule.hairWidth, borderColor: rule.hair, marginBottom: space.xl },
  linkedinBadge: { width: 22, height: 22, borderRadius: 3, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  linkedinBadgeText: { fontFamily: fonts.serifBold, fontSize: 13, color: colors.paper },
  linkedinText: { flex: 1, fontFamily: fonts.serifSemi, fontSize: 16, color: colors.accent },
  codeLabel: { fontFamily: fonts.archivoBold, fontSize: typeScale.label.fontSize, letterSpacing: typeScale.label.letterSpacing, textTransform: 'uppercase', color: colors.ink60, marginBottom: space.xs },
  codeInput: { borderBottomWidth: rule.thin, borderBottomColor: rule.ink, paddingVertical: space.s, fontFamily: fonts.serifSemi, fontSize: 22, letterSpacing: 2, color: colors.ink },
  codeInputError: { borderBottomColor: colors.claret },
  errRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.s },
  errDot: { display: 'none' },
  errDotText: { display: 'none' },
  errText: { fontFamily: fonts.serifItalic, fontSize: 14, color: colors.claret, flex: 1 },
  unlockBtn: { marginTop: space.xl, backgroundColor: colors.ink, borderRadius: 2, paddingVertical: space.l, alignItems: 'center' },
  unlockBtnDisabled: { opacity: 0.35 },
  unlockBtnText: { fontFamily: fonts.archivoBold, fontSize: typeScale.label.fontSize, letterSpacing: typeScale.label.letterSpacing, textTransform: 'uppercase', color: colors.paper },

  sheetHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: space.m },
  sheetTitle: { fontFamily: fonts.serifBold, fontSize: 24, lineHeight: 29, color: colors.ink, letterSpacing: -0.2, flex: 1 },
  sheetClose: { fontFamily: fonts.serif, fontSize: 15, color: colors.ink60 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: space.s, borderBottomWidth: rule.thin, borderBottomColor: rule.ink, marginBottom: space.l },
  searchGlyph: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink50 },
  searchInput: { flex: 1, paddingVertical: space.s + 2, fontFamily: fonts.serifItalic, fontSize: 17, color: colors.ink },
  listLabel: { fontFamily: fonts.archivoBold, fontSize: typeScale.label.fontSize, letterSpacing: typeScale.label.letterSpacing, textTransform: 'uppercase', color: colors.ink60, marginBottom: space.xs },
  noResults: { fontFamily: fonts.serifItalic, fontSize: 15, color: colors.ink60, paddingVertical: space.m },
  addCustomRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  addCustomHint: { fontFamily: fonts.serifItalic, fontSize: 13.5, color: colors.ink60, marginTop: space.xxs },
  candRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  candName: { fontFamily: fonts.serifSemi, fontSize: 17, color: colors.ink },
  candMeta: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, marginTop: space.xxs },
  candSector: { fontFamily: fonts.serif, fontSize: 13.5, color: colors.ink60 },
  candStageBadge: {},
  candStageText: { fontFamily: fonts.serifItalic, fontSize: 13.5, color: colors.ink60 },
  aiBadge: {},
  followBtn: { paddingVertical: space.s, paddingHorizontal: space.xs, minWidth: 64, alignItems: 'flex-end' },
  followBtnOn: {},
  followBtnOff: {},
  followText: { fontFamily: fonts.archivoBold, fontSize: typeScale.label.fontSize, letterSpacing: typeScale.label.letterSpacing, textTransform: 'uppercase' },
});
