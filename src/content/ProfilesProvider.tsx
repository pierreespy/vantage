/**
 * Fiches startups : télécharge `config.profilesUrl` (startups.json, ou .en.json),
 * met en cache, et expose :
 *   - `profiles` : toute la base (alimente aussi le répertoire « Ajouter un favori ») ;
 *   - `profileOf(name)` : la fiche d'une société. Si la routine ne l'a pas encore écrite,
 *     on construit une fiche provisoire avec ce que l'édition sait déjà (secteur, stade),
 *     le reste affiché « Non renseigné » ;
 *   - `openProfile(name)` : ouvre la feuille <StartupProfileSheet>, rendue ici une fois
 *     pour toute l'app (Journal et Favoris).
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '@/config';
import { catalog } from '@/data/favoris';
import { useSettings } from '@/state/settings';
import { useEdition } from './EditionProvider';
import { fetchLocalized, localizedKey } from './localized';
import { parseProfiles, profileKey, type StartupProfile } from './profileTypes';
import { StartupProfileSheet } from '@/components/StartupProfileSheet';

const CACHE_KEY = 'vantage.profiles.v1';

type ProfilesContextValue = {
  profiles: StartupProfile[];
  profileOf: (name: string) => StartupProfile;
  openProfile: (name: string) => void;
};

const ProfilesContext = createContext<ProfilesContextValue | null>(null);

export function ProfilesProvider({ children }: { children: React.ReactNode }) {
  const { language } = useSettings();
  const { stageOf, discoveredStartups } = useEdition();
  const [profiles, setProfiles] = useState<StartupProfile[]>([]);
  const [openName, setOpenName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(localizedKey(CACHE_KEY, language))
      .then((raw) => {
        const parsed = raw ? parseProfiles(JSON.parse(raw)) : null;
        if (parsed && active) setProfiles(parsed);
      })
      .catch(() => {});
    fetchLocalized(config.profilesUrl, language, parseProfiles)
      .then(({ data }) => {
        if (!active) return;
        setProfiles(data);
        AsyncStorage.setItem(localizedKey(CACHE_KEY, language), JSON.stringify({ startups: data })).catch(() => {});
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [language]);

  const byKey = useMemo(() => new Map(profiles.map((p) => [profileKey(p.name), p])), [profiles]);

  const profileOf = useCallback(
    (name: string): StartupProfile => {
      const k = profileKey(name);
      const found = byKey.get(k);
      const known =
        catalog.find((c) => profileKey(c.name) === k) ?? discoveredStartups.find((d) => profileKey(d.name) === k);
      const fallbackStage = known?.stage ?? stageOf(name) ?? null;
      if (found) {
        return {
          ...found,
          sector: found.sector ?? (known?.sector || null),
          stage: found.stage ?? fallbackStage,
        };
      }
      return {
        name,
        country: null,
        founded: null,
        sector: known?.sector || null,
        stage: fallbackStage,
        lastRound: null,
        linkedin: null,
        fit: null,
      };
    },
    [byKey, discoveredStartups, stageOf]
  );

  const openProfile = useCallback((name: string) => setOpenName(name), []);

  const value = useMemo(() => ({ profiles, profileOf, openProfile }), [profiles, profileOf, openProfile]);

  return (
    <ProfilesContext.Provider value={value}>
      {children}
      <StartupProfileSheet
        profile={openName ? profileOf(openName) : null}
        onClose={() => setOpenName(null)}
      />
    </ProfilesContext.Provider>
  );
}

export function useProfiles(): ProfilesContextValue {
  const ctx = useContext(ProfilesContext);
  if (!ctx) throw new Error('useProfiles must be used within a ProfilesProvider');
  return ctx;
}
