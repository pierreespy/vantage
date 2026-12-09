/**
 * WordView — the full "mot du jour" explainer for a single term, rendered as content
 * (no outer scroll/header). Used by the Mot du jour tab AND the Glossaire detail, so a
 * past term looks exactly like today's. The parent supplies the ScrollView + padding.
 *
 * Les sections montent en fondu, en cascade (<FadeInView>), et l'animation rejoue à
 * chaque changement de terme — c'est ce qui fait « tourner la page » quand on ouvre un
 * mot du glossaire.
 */
import { useSettings } from '@/state/settings';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { FadeInView } from '@/components/FadeInView';
import type { Word } from '@/content/types';
import { colors, rule, space, type as typeScale } from '@/theme';
import { DoubleRule, SectionRule } from '@/components/Editorial';
import { fonts } from '@/fonts';

/** Anatomy brick colors, by position (guidage / attache / ogive). */

/** Rubric header: label + a rule to the right. */
function SectionHeader({ label, color }: { label: string; color: string; rule?: 'strong' | 'faint' }) {
  return <SectionRule label={label} color={color} style={styles.sectionHead} />;
}

export function WordView({ word }: { word: Word }) {
  const { t } = useSettings();
  return (
    <>
      {/* HERO */}
      <FadeInView index={0} replayKey={word.term} style={styles.hero}>
        <Text style={styles.heroKicker}>
          {t.word.decoded}
          <Text style={styles.heroField}>{`  ·  ${word.field}`}</Text>
        </Text>
        <Text style={styles.term}>{word.term}</Text>
        <Text style={styles.full}>{word.full}</Text>
        <Text style={styles.fr}>{word.fr}</Text>
        <DoubleRule style={{ marginTop: space.l, marginBottom: space.l }} />
        <Text style={styles.definition}>{word.definition}</Text>
      </FadeInView>

      {/* ANATOMIE */}
      <FadeInView index={1} replayKey={word.term}>
        <SectionHeader label={t.word.anatomy} color={colors.claret} />
      </FadeInView>
      <FadeInView index={2} replayKey={word.term} style={styles.partsRow}>
        {word.parts.map((p, i) => (
          <View key={p.label} style={[styles.part, i > 0 && styles.partRuled]}>
            <Text style={styles.partN}>{i + 1}</Text>
            <Text style={styles.partLabel}>{p.label}</Text>
            <Text style={styles.partRole}>{p.role}</Text>
          </View>
        ))}
      </FadeInView>

      {/* COMMENT ÇA MARCHE */}
      <FadeInView index={3} replayKey={word.term}>
        <SectionHeader label={t.word.howItWorks} color={colors.claret} />
      </FadeInView>
      {word.how.map((s, i) => (
        <FadeInView key={s.n} index={4 + i} replayKey={word.term} style={styles.step}>
          <Text style={styles.stepN}>{s.n}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.stepH}>{s.h}</Text>
            <Text style={styles.stepT}>{s.t}</Text>
          </View>
        </FadeInView>
      ))}

      {/* POURQUOI EN VOGUE */}
      <FadeInView index={4 + word.how.length} replayKey={word.term} style={styles.whyBlock}>
        <Text style={styles.whyLabel}>{t.word.whyTrending}</Text>
        <Text style={styles.whyText}>{word.why}</Text>
      </FadeInView>

      {/* STARTUPS QUI L'UTILISENT */}
      {(word.startups ?? []).length > 0 ? (
        <>
          <FadeInView index={5 + word.how.length} replayKey={word.term}>
            <SectionHeader label={t.word.startupsUsing} color={colors.claret} rule="faint" />
          </FadeInView>
          <View style={{ marginBottom: 18 }}>
            {word.startups.map((s, i) => (
              <FadeInView
                key={s.name + i}
                index={6 + word.how.length + i}
                replayKey={word.term}
                style={styles.startup}
              >
                <View style={styles.startupHead}>
                  <Text style={styles.startupName}>{s.name}</Text>
                  {s.place ? <Text style={styles.startupPlace}>{s.place}</Text> : null}
                </View>
                <Text style={styles.startupUse}>{s.use}</Text>
              </FadeInView>
            ))}
          </View>
        </>
      ) : null}

      {/* SOURCES — de quoi l'explication est tirée, pour montrer que rien n'est inventé */}
      {(word.sources ?? []).length > 0 ? (
        <FadeInView index={7 + word.how.length + (word.startups ?? []).length} replayKey={word.term}>
          <SectionHeader label={t.word.sources} color={colors.claret} rule="faint" />
          <Text style={styles.sourcesNote}>{t.word.sourcesNote}</Text>
          <View style={{ marginBottom: 18 }}>
            {(word.sources ?? []).map((s, i) => (
              <Pressable
                key={s.url + i}
                onPress={() => Linking.openURL(s.url).catch(() => {})}
                accessibilityRole="link"
                style={styles.source}
              >
                <Text style={styles.sourceN}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sourcePublisher}>{s.publisher}</Text>
                  <Text style={styles.sourceTitle}>{s.title}</Text>
                </View>
                <Text style={styles.sourceArrow}>↗</Text>
              </Pressable>
            ))}
          </View>
        </FadeInView>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  // hero : pas d'encadré, un titre de dictionnaire composé en grand
  hero: { marginBottom: space.s },
  heroKicker: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.claret,
  },
  heroField: { fontFamily: fonts.serif, color: colors.ink60, letterSpacing: typeScale.meta.letterSpacing },
  term: {
    fontFamily: fonts.serifBold,
    fontSize: 56,
    // lineHeight >= fontSize + marge pour que les jambages ne soient pas coupés sur iOS.
    lineHeight: 64,
    letterSpacing: -1,
    color: colors.ink,
    marginTop: space.m,
  },
  full: { fontFamily: fonts.serifSemi, fontSize: 18, lineHeight: 24, color: colors.ink90 },
  fr: { fontFamily: fonts.serifItalic, fontSize: 16, lineHeight: 22, color: colors.ink60, marginTop: space.xxs },
  definition: { fontFamily: fonts.serif, ...typeScale.deck, color: colors.ink90 },

  sectionHead: { marginTop: space.section, marginBottom: space.l },

  // anatomie : trois colonnes séparées par des filets verticaux
  partsRow: { flexDirection: 'row' },
  part: { flex: 1, paddingRight: space.m },
  partRuled: { borderLeftWidth: rule.hairWidth, borderLeftColor: rule.hair, paddingLeft: space.m },
  partN: { fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 26, color: colors.accent },
  partLabel: { fontFamily: fonts.serifBold, fontSize: 15, lineHeight: 19, color: colors.ink, marginTop: space.xs },
  partRole: { fontFamily: fonts.serifItalic, fontSize: 13.5, lineHeight: 19, color: colors.ink60, marginTop: space.xs },

  // étapes
  step: { flexDirection: 'row', gap: space.l, paddingVertical: space.m, borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  stepN: { fontFamily: fonts.serifBold, fontSize: 28, lineHeight: 30, color: colors.accent, width: 22 },
  stepH: { fontFamily: fonts.serifBold, ...typeScale.title, color: colors.ink, marginBottom: space.xxs },
  stepT: { fontFamily: fonts.serif, ...typeScale.small, color: colors.ink70 },

  // pourquoi en vogue : filet pétrole à gauche, italique
  whyBlock: { marginTop: space.section, paddingLeft: space.m, borderLeftWidth: 2, borderLeftColor: colors.accent },
  whyLabel: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.accent,
    marginBottom: space.xs,
  },
  whyText: { fontFamily: fonts.serifItalic, ...typeScale.body, color: colors.ink90 },

  // startups qui l'utilisent
  startup: { paddingVertical: space.m, borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  startupHead: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, flexWrap: 'wrap' },
  startupName: { fontFamily: fonts.serifBold, fontSize: 17, color: colors.ink, flexShrink: 1 },
  startupPlace: { fontFamily: fonts.serifItalic, fontSize: 14, color: colors.ink50 },
  startupUse: { fontFamily: fonts.serif, ...typeScale.small, color: colors.ink70, marginTop: space.xs },

  // sources
  sourcesNote: { fontFamily: fonts.serifItalic, fontSize: 14, lineHeight: 20, color: colors.ink60, marginBottom: space.s },
  source: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m, paddingVertical: space.m, borderTopWidth: rule.hairWidth, borderTopColor: rule.hair },
  sourceN: { fontFamily: fonts.serifBold, fontSize: 15, lineHeight: 20, color: colors.accent, width: 14 },
  sourcePublisher: {
    fontFamily: fonts.archivoSemi,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink50,
  },
  sourceTitle: { fontFamily: fonts.serif, fontSize: 15, lineHeight: 21, color: colors.ink90, marginTop: space.xxs },
  sourceArrow: { fontFamily: fonts.serif, fontSize: 15, lineHeight: 20, color: colors.accent },
});
