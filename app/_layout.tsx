/**
 * Root layout — loads fonts, sets up providers, and hosts the tab navigator.
 */
import React from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppFonts } from '@/fonts';
import { colors, layout } from '@/theme';
import { FavoritesProvider } from '@/state/favorites';
import { FavoritesSyncProvider } from '@/state/favoritesSync';
import { SettingsProvider } from '@/state/settings';
import { NotificationsProvider } from '@/state/notifications';
import { ShareProvider } from '@/lib/useShareCard';
import { FavSyncConsentModal } from '@/components/FavSyncConsentModal';
import { NotifPrimerModal } from '@/components/NotifPrimerModal';
import { EditionProvider } from '@/content/EditionProvider';
import { GlossaryProvider } from '@/content/GlossaryProvider';
import { NewsProvider } from '@/content/NewsProvider';
import { AccessProvider } from '@/content/AccessProvider';
import { ProfilesProvider } from '@/content/ProfilesProvider';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();

  // Keep the (paper) ground visible while the editorial fonts load, so the app
  // never flashes a system-font frame.
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.paper }} />;
  }

  return (
    <SafeAreaProvider>
      <SettingsProvider>
      <EditionProvider>
        <ProfilesProvider>
        <GlossaryProvider>
          <NewsProvider>
            <AccessProvider>
              <FavoritesProvider>
                <FavoritesSyncProvider>
                  <NotificationsProvider>
                    <ShareProvider>
                      <StatusBar style="dark" />
                      {/* iPad : colonne centrée à largeur max ; plein écran sur iPhone. */}
                      <View style={{ flex: 1, backgroundColor: colors.paper }}>
                        <View style={{ flex: 1, width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' }}>
                          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
                            <Stack.Screen name="(tabs)" />
                          </Stack>
                        </View>
                      </View>
                      <FavSyncConsentModal />
                      <NotifPrimerModal />
                    </ShareProvider>
                  </NotificationsProvider>
                </FavoritesSyncProvider>
              </FavoritesProvider>
            </AccessProvider>
          </NewsProvider>
        </GlossaryProvider>
        </ProfilesProvider>
      </EditionProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
