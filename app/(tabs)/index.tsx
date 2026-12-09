/**
 * Journal tab — native "Veille" screen (design 2a): the European MedTech watch.
 *
 * Mise en page « quotidien classique » : manchette (date entre filets, VANTAGE
 * CHRONICLE, rubriques, double filet) qui défile avec la page, bande de cotations, puis
 * la une sur toute la largeur, et chaque partie introduite par un intertitre entre
 * filets. Aucune boîte : filets fins et espace. Les actions (fiche, partage, suivi) sont
 * une ligne de petites capitales sous chaque article. Contenu : the lead article
 * (★ favorite + clickable title), "L'avancée du jour" (the tech/clinical step forward,
 * decrypted), the "deal du jour" card (finance is one arm among others — both cards are
 * optional), the European brèves grouped by pillar (Tech & clinique, Réglementaire &
 * marché, Nouvelles pousses, Financement — see pillars.ts) and a short "Hors Europe"
 * section. Titles open the source article in the system browser. Pull down to fetch the
 * day's edition.
 *
 * All content comes from the shared daily Edition (useEdition).
 *
 * Animations : chaque bloc (ticker, une, deal, brèves) monte en fondu en cascade à
 * l'ouverture — et rejoue après un pull-to-refresh qui rapporte une nouvelle édition
 * (`replayKey` = date de l'édition). Les ★ font un « pop », les titres s'enfoncent
 * légèrement au toucher. Haptique : `hapticMedium` au déclenchement du refresh,
 * `hapticLight` à l'ouverture d'un article, succès/erreur sur les favoris.
 */
import React, { useCallback } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { useEdition } from '@/content/EditionProvider';
import { useFavorites } from '@/state/favorites';
import { useNotifications } from '@/state/notifications';
import { useShareCard } from '@/lib/useShareCard';
import { leadCardData, milestoneCardData, dealCardData, brefCardData } from '@/lib/shareData';
import { FadeInView } from '@/components/FadeInView';
import { useProfiles } from '@/content/ProfilesProvider';
import { PressableScale } from '@/components/PressableScale';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { useSettings } from '@/state/settings';
import { THEMES } from '@/i18n/strings';
import type { Bref } from '@/content/types';
import { groupByPillar } from '@/content/pillars';
import { splitFrance } from '@/content/france';
import { Ticker } from '@/components/Ticker';
import { ArticleActions, DoubleRule, Kicker, Meta, MetaLine, SectionRule } from '@/components/Editorial';
import { colors, glass, layout, rule, space, type as typeScale } from '@/theme';
import { fonts } from '@/fonts';
import { hapticLight, hapticMedium } from '@/lib/haptics';

const openLink = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const { edition, source, contentLanguage, loading, refresh, usesAI } = useEdition();
  const { theme, language, t } = useSettings();
  const themeLabel = THEMES.find((th) => th.code === theme)?.label ?? 'MedTech';
  const { isFollowed, toggle } = useFavorites();
  const { noteRead } = useNotifications();
  const { shareCard, sharing } = useShareCard();
  const { openProfile } = useProfiles();
  const { lead, milestone, deal, ticker, brefsEurope, brefsIntl } = edition;
  const { france: brefsFrance, rest: brefsEuropeRest } = splitFrance(brefsEurope);
  const europeByPillar = groupByPillar(brefsEuropeRest);
  // Cascade offset of the Europe groups: after the 4 top blocks and the France section.
  const frOffset = brefsFrance.length > 0 ? 1 + brefsFrance.length : 0;

  const onRefresh = useCallback(() => {
    // Le geste est confirmé dès qu'il part : la requête, elle, peut durer.
    hapticMedium();
    refresh();
  }, [refresh]);

  // Opening an article is the "first read" signal that arms the morning-notification
  // primer (see src/state/notifications.tsx). Every source link routes through here.
  const openArticle = useCallback(
    (url: string) => {
      hapticLight();
      noteRead();
      openLink(url);
    },
    [noteRead]
  );

  // <FavoriteStar> se charge du « pop » (ajout/retrait) ou du tremblement + retour
  // d'erreur quand `toggle` renvoie false (maximum de favoris atteint).
  const onToggleFav = (name: string) => toggle(name);

  // Rejoue la cascade d'apparition quand l'édition change (nouvelle date après refresh).
  const replayKey = edition.dateLong;

  const brefProps = (b: Bref) => ({
    bref: b,
    ai: b.ai || usesAI(b.company),
    followed: isFollowed(b.company),
    onFav: () => onToggleFav(b.company),
    onProfile: () => openProfile(b.company),
    onOpen: openArticle,
    onShare: () => shareCard(brefCardData(b, edition.dateLong, t)),
    shareDisabled: sharing,
  });

  let n = 4; // rang de cascade après manchette, une, avancée, deal

  return (
    <View style={styles.root}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space.m }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        <View style={styles.column}>
          {/* MANCHETTE */}
          <View style={styles.dateline}>
            <Text style={styles.datelineText}>{edition.dateLong}</Text>
            <Text style={styles.datelineText}>{t.journal.coverage(themeLabel)}</Text>
          </View>
          <Text style={styles.nameplate} accessibilityRole="header">
            VANTAGE{'\n'}<Text style={styles.nameplateAccent}>CHRONICLE</Text>
          </Text>
          <ThemeSwitch />
          {theme !== 'medtech' && source === 'sample' ? (
            <Text style={styles.themeNotice}>{t.journal.themeUnavailable(themeLabel)}</Text>
          ) : source !== 'sample' && contentLanguage !== language ? (
            <Text style={styles.themeNotice}>{t.journal.translationUnavailable}</Text>
          ) : null}
          <DoubleRule style={{ marginTop: space.m }} />

          {/* cotations */}
          <FadeInView index={0} replayKey={replayKey} style={styles.tickerWrap}>
            <Ticker items={ticker} />
          </FadeInView>

          {/* LA UNE */}
          <FadeInView index={1} replayKey={replayKey} style={styles.lead}>
            <Text style={styles.leadKicker}>
              {lead.kicker || t.journal.leadKicker}
            </Text>
            <PressableScale
              activeScale={0.99}
              onPress={() => openArticle(lead.url)}
              accessibilityRole="link"
              haptic={false}
            >
              <Text style={styles.leadTitle}>{lead.title}</Text>
            </PressableScale>
            <Text style={styles.deck}>{lead.deck}</Text>
            <ArticleActions
              company={lead.company}
              byline={[lead.company, lead.ai || usesAI(lead.company) ? t.common.ai : null].filter(Boolean).join(' · ')}
              followed={isFollowed(lead.company)}
              onFav={() => onToggleFav(lead.company)}
              onProfile={() => openProfile(lead.company)}
              onShare={() => shareCard(leadCardData(lead, edition.dateLong, t))}
              shareDisabled={sharing}
            />
          </FadeInView>

          {/* L'AVANCÉE DU JOUR */}
          {milestone ? (
            <FadeInView index={2} replayKey={replayKey}>
              <SectionRule label={t.journal.milestoneBar} style={styles.sectionGap} />
              <View style={[styles.card, styles.cardMilestone]}>
              <MetaLine
                signal={milestone.signalType}
                parts={[milestone.company, milestone.place, milestone.sector]}
                ai={milestone.ai || usesAI(milestone.company)}
                style={styles.metaRow}
              />
              <PressableScale
                activeScale={0.99}
                onPress={() => openArticle(milestone.url)}
                accessibilityRole="link"
                haptic={false}
              >
                <Text style={styles.headline}>{milestone.title}</Text>
              </PressableScale>
              <Kicker style={styles.milestoneTag}>{milestone.milestone}</Kicker>
              <Text style={styles.body}>{milestone.summary}</Text>
              {milestone.why ? (
                <View style={styles.why}>
                  <Kicker color={colors.accent}>{t.journal.whyItMatters}</Kicker>
                  <Text style={styles.whyText}>{milestone.why}</Text>
                </View>
              ) : null}
              <ArticleActions
                company={milestone.company}
                followed={isFollowed(milestone.company)}
                onFav={() => onToggleFav(milestone.company)}
                onProfile={() => openProfile(milestone.company)}
                onShare={() => shareCard(milestoneCardData(milestone, edition.dateLong, t))}
                shareDisabled={sharing}
              />
              </View>
            </FadeInView>
          ) : null}

          {/* LE DEAL DU JOUR — le bras financier */}
          {deal ? (
            <FadeInView index={3} replayKey={replayKey}>
              <SectionRule label={t.journal.dealOfDay} style={styles.sectionGap} />
              <View style={[styles.card, styles.cardDeal]}>
              <View style={styles.dealHead}>
                <Text style={styles.dealAmount} adjustsFontSizeToFit numberOfLines={1}>{deal.amount}</Text>
                <View style={styles.dealWho}>
                  <Meta parts={[deal.round, deal.ai || usesAI(deal.company) ? t.common.ai : null]} />
                  <PressableScale
                    activeScale={0.98}
                    onPress={() => openArticle(deal.url)}
                    accessibilityRole="link"
                    haptic={false}
                  >
                    <Text style={styles.dealCompany}>{deal.company}</Text>
                  </PressableScale>
                </View>
              </View>
              <Text style={styles.body}>{deal.thesis}</Text>
              <ArticleActions
                company={deal.company}
                followed={isFollowed(deal.company)}
                onFav={() => onToggleFav(deal.company)}
                onProfile={() => openProfile(deal.company)}
                onShare={() => shareCard(dealCardData(deal, edition.dateLong, t))}
                shareDisabled={sharing}
              />
              </View>
            </FadeInView>
          ) : null}

          {/* FRANCE — les brèves françaises, toutes rubriques confondues */}
          {brefsFrance.length > 0 ? (
            <FadeInView index={n++} replayKey={replayKey}>
              <SectionRule label={t.journal.france} color={colors.accent} style={styles.sectionGap} />
            </FadeInView>
          ) : null}
          {brefsFrance.map((b, i) => (
            <BrefRow key={b.url + i} num={i + 1} index={n++} replayKey={replayKey} first={i === 0} {...brefProps(b)} />
          ))}

          {/* EUROPE — une section par rubrique */}
          {europeByPillar.map(({ pillar, items }) => (
            <React.Fragment key={pillar}>
              <FadeInView index={n++} replayKey={replayKey}>
                <SectionRule label={`${t.journal.europe} · ${t.pillars[pillar]}`} style={styles.sectionGap} />
              </FadeInView>
              {items.map((b, i) => (
                <BrefRow key={b.url + i} num={i + 1} index={n++} replayKey={replayKey} first={i === 0} {...brefProps(b)} />
              ))}
            </React.Fragment>
          ))}

          {/* HORS EUROPE */}
          {brefsIntl.length > 0 ? (
            <FadeInView index={n++} replayKey={replayKey}>
              <SectionRule label={t.journal.outsideEurope} color={colors.ink60} style={styles.sectionGap} />
            </FadeInView>
          ) : null}
          {brefsIntl.map((b, i) => (
            <BrefRow key={b.url + i} num={i + 1} index={n++} replayKey={replayKey} first={i === 0} {...brefProps(b)} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function BrefRow({
  bref,
  num,
  first,
  index,
  replayKey,
  ai = false,
  followed,
  onFav,
  onProfile,
  onOpen,
  onShare,
  shareDisabled = false,
}: {
  bref: Bref;
  /** Numéro dans la rubrique (01, 02…). */
  num: number;
  /** Premier de sa rubrique : pas de filet au-dessus (l'intertitre en tient lieu). */
  first: boolean;
  /** Rang global dans la page — décale l'apparition en cascade. */
  index: number;
  replayKey?: string | number;
  ai?: boolean;
  followed: boolean;
  /** Bascule le favori ; renvoie `false` si l'action est refusée. */
  onFav: () => boolean;
  /** Ouvre la fiche de la société. */
  onProfile: () => void;
  onOpen: (url: string) => void;
  onShare: () => void;
  shareDisabled?: boolean;
}) {
  return (
    <FadeInView index={index} replayKey={replayKey} style={[styles.card, styles.bref]}>
      <Text style={styles.brefNum}>{String(num).padStart(2, '0')}</Text>
      <View style={{ flex: 1 }}>
        <MetaLine signal={bref.signalType} parts={[bref.company, bref.place, bref.sector]} ai={ai} style={styles.metaRow} />
        <PressableScale
          activeScale={0.99}
          onPress={() => onOpen(bref.url)}
          accessibilityRole="link"
          haptic={false}
        >
          <Text style={styles.brefTitle}>{bref.title}</Text>
        </PressableScale>
        <Text style={styles.brefSummary}>{bref.summary}</Text>
        <ArticleActions
          company={bref.company}
          ruled={false}
          followed={followed}
          onFav={onFav}
          onProfile={onProfile}
          onShare={onShare}
          shareDisabled={shareDisabled}
        />
      </View>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  scroll: { paddingHorizontal: space.page, paddingBottom: 132 },
  /** Colonne de lecture : pleine largeur sur iPhone, ~70 signes centrés sur iPad. */
  column: { width: '100%', maxWidth: layout.readingWidth, alignSelf: 'center' },

  // manchette
  dateline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.m,
    paddingVertical: space.s - 2,
    borderTopWidth: rule.thin,
    borderBottomWidth: rule.thin,
    borderColor: rule.ink,
  },
  datelineText: {
    fontFamily: fonts.mono,
    fontSize: typeScale.meta.fontSize,
    letterSpacing: typeScale.meta.letterSpacing,
    textTransform: 'uppercase',
    color: colors.ink60,
    flexShrink: 1,
  },
  nameplate: {
    fontFamily: fonts.serifBold,
    ...typeScale.masthead,
    letterSpacing: 0.6,
    color: colors.ink,
    textAlign: 'center',
    marginTop: space.l,
    marginBottom: space.xs,
  },
  nameplateAccent: { color: colors.accent },
  themeNotice: {
    fontFamily: fonts.serifItalic,
    fontSize: 13,
    color: colors.claret,
    textAlign: 'center',
    marginTop: space.s,
  },

  // cotations
  tickerWrap: {
    marginHorizontal: -space.page,
    paddingHorizontal: space.page,
    paddingVertical: space.m - 2,
    borderBottomWidth: rule.hairWidth,
    borderBottomColor: rule.hair,
  },

  // la une
  lead: { marginTop: space.xxl },
  leadKicker: {
    fontFamily: fonts.archivoBold,
    fontSize: typeScale.label.fontSize,
    letterSpacing: typeScale.label.letterSpacing,
    textTransform: 'uppercase',
    color: colors.claret,
    marginBottom: space.m - 2,
  },
  leadTitle: {
    fontFamily: fonts.serifBold,
    ...typeScale.lead,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  deck: {
    fontFamily: fonts.serif,
    ...typeScale.deck,
    color: colors.ink80,
    marginTop: space.m,
  },

  sectionGap: { marginTop: space.section - space.s, marginBottom: space.m },
  metaRow: { marginBottom: space.xs + 2 },
  headline: { fontFamily: fonts.serifBold, ...typeScale.headline, letterSpacing: -0.15, color: colors.ink },
  milestoneTag: { color: colors.claret, marginTop: space.s, marginBottom: space.s },
  body: { fontFamily: fonts.serif, ...typeScale.body, color: colors.ink80 },
  why: {
    marginTop: space.l,
    paddingLeft: space.m,
    borderLeftWidth: 2,
    borderLeftColor: colors.accent,
    gap: space.xs,
  },
  whyText: { fontFamily: fonts.serifItalic, ...typeScale.body, color: colors.ink80 },

  // deal
  dealHead: { flexDirection: 'row', alignItems: 'flex-end', gap: space.l, marginBottom: space.m },
  dealAmount: {
    fontFamily: fonts.serifBold,
    ...typeScale.figure,
    letterSpacing: -1,
    color: colors.accent,
    fontVariant: ['lining-nums', 'tabular-nums'],
    maxWidth: '62%',
  },
  dealWho: { flex: 1, paddingBottom: space.xs, gap: space.xxs },
  dealCompany: { fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 26, color: colors.ink },

  // brèves
  bref: { flexDirection: 'row', gap: space.m, marginBottom: space.m },
  /** Encadré d'article : fond papier éclairci, filet fin, coins doux. Chaque article se
   *  détache nettement ; l'avancée (pétrole) et le deal (encre) portent un filet de tête. */
  card: {
    backgroundColor: glass.cardFill,
    borderWidth: rule.hairWidth,
    borderColor: rule.hair,
    borderRadius: 10,
    padding: space.l,
  },
  cardMilestone: { borderTopWidth: 3, borderTopColor: colors.accent },
  cardDeal: { borderTopWidth: 3, borderTopColor: colors.ink },
  brefNum: {
    width: 20,
    fontFamily: fonts.monoMed,
    fontSize: 12,
    lineHeight: 15,
    color: colors.ink40,
    fontVariant: ['tabular-nums'],
  },
  brefTitle: { fontFamily: fonts.serifSemi, ...typeScale.title, color: colors.ink },
  brefSummary: { fontFamily: fonts.serif, ...typeScale.small, color: colors.ink70, marginTop: space.xs + 2 },

});
