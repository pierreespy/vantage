/**
 * Glossaire — a searchable, full-screen browser of every past "mot du jour".
 *
 * Opened from the Mot du jour tab. Two states in one modal: a searchable LIST of all
 * terms (newest first), and a DETAIL that reuses <WordView> so a past term reads
 * exactly like today's. Today's term is merged in from the live edition so it shows
 * immediately, even before the generation task appends it to words.json.
 *
 * Animations/haptique : les entrées de la liste apparaissent en cascade (et rejouent
 * quand la recherche change), chaque ligne s'enfonce au toucher, et l'ouverture d'un
 * terme émet une vibration de sélection.
 */
import { useSettings } from '@/state/settings';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlossary } from '@/content/GlossaryProvider';
import { useEdition } from '@/content/EditionProvider';
import type { GlossaryWord } from '@/content/types';
import { WordView } from './WordView';
import { FadeInView } from './FadeInView';
import { PressableScale } from './PressableScale';
import { hapticTap } from '@/lib/haptics';
import { colors, layout, rule, space, type as typeScale } from '@/theme';
import { SectionRule } from './Editorial';
import { fonts } from '@/fonts';

/** Lowercase + fold French accents so "reglementaire" matches "Réglementaire".
 *  (Avoids String.normalize, whose ICU support is uneven on Hermes.) */
function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[àâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[îï]/g, 'i')
    .replace(/[ôö]/g, 'o')
    .replace(/[ûüù]/g, 'u')
    .replace(/ç/g, 'c');
}

export function GlossaireModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useSettings();
  const insets = useSafeAreaInsets();
  const { words } = useGlossary();
  const { edition } = useEdition();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<GlossaryWord | null>(null);

  // Merge today's term from the live edition at the top if words.json doesn't have it yet.
  const all = useMemo<GlossaryWord[]>(() => {
    const today: GlossaryWord = { ...edition.word, date: '', dateLong: edition.dateLong };
    const has = words.some((w) => fold(w.term) === fold(today.term));
    return has ? words : [today, ...words];
  }, [words, edition]);

  const results = useMemo<GlossaryWord[]>(() => {
    const q = fold(query.trim());
    if (!q) return all;
    return all.filter((w) =>
      fold(`${w.term} ${w.full} ${w.fr} ${w.field} ${w.definition}`).includes(q)
    );
  }, [all, query]);

  // Reset transient state each time the modal closes, so it reopens clean.
  const close = () => {
    hapticTap();
    setSelected(null);
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={selected ? () => setSelected(null) : close}>
      <View style={styles.ground}>
      <View style={styles.root}>
        {/* HEADER */}
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          {selected ? (
            <Pressable
              onPress={() => {
                hapticTap();
                setSelected(null);
              }}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.headerAction}>{t.word.glossaryBack}</Text>
            </Pressable>
          ) : (
            <Text style={styles.eyebrow}>{t.word.glossaryEyebrow}</Text>
          )}
          <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.common.close}>
            <Text style={styles.close}>{t.common.close}</Text>
          </Pressable>
        </View>

        {selected ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.detailScroll}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.detailDate}>{selected.dateLong}</Text>
            <WordView word={selected} />
          </ScrollView>
        ) : (
          <>
            <Text style={styles.title}>{t.word.glossary}</Text>
            <View style={styles.searchWrap}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.word.searchTerm}
                placeholderTextColor={colors.ink50}
                style={styles.search}
                autoCorrect={false}
                autoCapitalize="none"
                clearButtonMode="while-editing"
                returnKeyType="search"
              />
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.listScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {results.length === 0 ? (
                <Text style={styles.empty}>{t.word.noTerm(query.trim())}</Text>
              ) : (
                results.map((w, i) => (
                  <FadeInView key={w.term + i} index={i} replayKey={query} distance={10}>
                    {/* La date devient un intertitre, posé une fois par jour. */}
                    {i === 0 || results[i - 1].dateLong !== w.dateLong ? (
                      <SectionRule label={w.dateLong} color={colors.ink60} style={i === 0 ? styles.dayFirst : styles.day} />
                    ) : null}
                    <PressableScale
                      onPress={() => {
                        hapticTap();
                        setSelected(w);
                      }}
                      style={[styles.row, !(i === 0 || results[i - 1].dateLong !== w.dateLong) && styles.rowRuled]}
                      activeScale={0.98}
                      haptic={false}
                      accessibilityRole="button"
                    >
                      <Text style={styles.rowTerm}>{w.term}</Text>
                      <Text style={styles.rowFull}>{w.full}</Text>
                      <Text style={styles.rowFr}>{w.fr}</Text>
                    </PressableScale>
                  </FadeInView>
                ))
              )}
            </ScrollView>
          </>
        )}
      </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },
  ground: { flex: 1, backgroundColor: colors.paper },

  header: {
    paddingHorizontal: space.page,
    paddingBottom: space.s,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.accent,
  },
  headerAction: { fontFamily: fonts.serifSemi, fontSize: 16, color: colors.accent },
  close: { fontFamily: fonts.serif, fontSize: 16, color: colors.ink60 },

  title: {
    fontFamily: fonts.serifBold,
    fontSize: 34,
    lineHeight: 40,
    color: colors.ink,
    letterSpacing: -0.3,
    paddingHorizontal: space.page,
    marginBottom: space.m,
  },

  // recherche : un simple filet de saisie, pas de boîte arrondie
  searchWrap: { paddingHorizontal: space.page, marginBottom: space.s },
  search: {
    borderBottomWidth: rule.thin,
    borderBottomColor: rule.ink,
    paddingVertical: space.s + 2,
    fontFamily: fonts.serifItalic,
    fontSize: 17,
    color: colors.ink,
  },

  listScroll: { paddingHorizontal: space.page, paddingTop: space.s, paddingBottom: 132 },
  dayFirst: { marginTop: space.l, marginBottom: space.xs },
  day: { marginTop: space.xxl, marginBottom: space.xs },
  row: { paddingVertical: space.m },
  rowRuled: { borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  rowTerm: { fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 27, color: colors.ink, letterSpacing: -0.3 },
  rowFull: { fontFamily: fonts.serifSemi, fontSize: 15, lineHeight: 20, color: colors.ink80, marginTop: space.xxs },
  rowFr: { fontFamily: fonts.serifItalic, fontSize: 14, lineHeight: 19, color: colors.ink60, marginTop: space.xxs },
  empty: {
    fontFamily: fonts.serifItalic,
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink60,
    paddingTop: space.section,
    textAlign: 'center',
  },

  detailScroll: { paddingHorizontal: space.page, paddingTop: space.s, paddingBottom: 132 },
  detailDate: {
    fontFamily: fonts.mono,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink60,
    marginBottom: space.l,
  },
});
