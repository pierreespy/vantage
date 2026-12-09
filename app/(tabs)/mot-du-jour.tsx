/**
 * Mot du jour tab — native.
 *
 * Full-screen explainer of the day's bio/med term, rendered by <WordView> (shared
 * with the Glossaire detail). A "Glossaire" button in the header opens the searchable
 * archive of every past term.
 *
 * Le bouton Glossaire s'enfonce au toucher et vibre légèrement à l'ouverture ; le
 * contenu du mot monte en fondu (voir <WordView>).
 */
import { useSettings } from '@/state/settings';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEdition } from '@/content/EditionProvider';
import { WordView } from '@/components/WordView';
import { GlossaireModal } from '@/components/GlossaireModal';
import { ShareButton } from '@/components/ShareButton';
import { PressableScale } from '@/components/PressableScale';
import { useShareCard } from '@/lib/useShareCard';
import { wordCardData } from '@/lib/shareData';
import { colors, layout, space, type as typeScale } from '@/theme';
import { DoubleRule } from '@/components/Editorial';
import { fonts } from '@/fonts';

export default function MotDuJourScreen() {
  const insets = useSafeAreaInsets();
  const { edition } = useEdition();
  const { word } = edition;
  const { t } = useSettings();
  const { shareCard, sharing } = useShareCard();
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  return (
    <View style={styles.root}>
      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.date, { flex: 1 }]}>{edition.dateLong}</Text>
          <ShareButton
            onPress={() => shareCard(wordCardData(word, edition.dateLong, t))}
            disabled={sharing}
            textStyle={styles.action}
          />
          <PressableScale
            onPress={() => setGlossaryOpen(true)}
            activeScale={0.93}
            accessibilityRole="button"
            accessibilityLabel={t.word.openGlossary}
            hitSlop={8}
          >
            <Text style={[styles.action, { color: colors.accent }]}>{t.word.glossary}</Text>
          </PressableScale>
        </View>
        <Text style={styles.h1}>{t.word.title}</Text>
        <DoubleRule style={{ marginTop: space.m }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <WordView word={word} />
      </ScrollView>

      <GlossaireModal visible={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: { paddingHorizontal: space.page, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.l },
  date: {
    fontFamily: fonts.mono,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink60,
    marginBottom: space.xxs,
  },
  h1: { fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 40, color: colors.ink, letterSpacing: -0.3 },
  action: {
    fontFamily: fonts.archivoSemi,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing + 0.4,
    textTransform: 'uppercase',
    color: colors.ink60,
  },
  scroll: { paddingHorizontal: space.page, paddingTop: space.xxl, paddingBottom: 132, width: '100%', maxWidth: layout.readingWidth + 2 * space.page, alignSelf: 'center' },
});
