import React, { useEffect, useMemo, useState } from 'react';
import { setHapticListener } from '../constants/haptics';
import { playSoundForVerb } from '../utils/sounds';
import { View } from 'react-native';
import { Stack, SplashScreen, usePathname } from 'expo-router';
import { ensureFonts } from '../utils/runtimeFonts';
import { preloadSounds } from '../utils/sounds';
import { AnimatedSplash, nativeSplashGone } from '../components/brand/AnimatedSplash';
import { ReduceMotion, ReducedMotionConfig } from 'react-native-reanimated';
import { useReduceMotion } from '../components/motion/useReduceMotion';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SettingsProvider, useSettings } from '../context/SettingsContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { useShareColorSync } from '../hooks/useShareColorSync';
import { useResponsive } from '../hooks/useResponsive';
import { ContentColumn } from '../components/layout/ContentColumn';
import { ThemeM3Provider } from '../context/ThemeM3Provider';
import { EngineProvider, useEngineStatus } from '../context/EngineContext';
import { useVideoSiteRefresh } from '../components/transfers/useVideoSiteRefresh';
import NavigationBarSync from '../components/NavigationBarSync';
import NavigationBarBackdrop from '../components/NavigationBarBackdrop';
import { NoticeHost } from '../components/ui/NoticeHost';
import { MobileAskHost } from '../components/MobileAskHost';
import { UpdatePrompt } from '../components/UpdatePrompt';
import { StarPrompt } from '../components/StarPrompt';
import { HighlightSheet } from '../components/HighlightSheet';
import { ShareHandoff } from '../components/ShareHandoff';
import { syncScheduleToNative } from '../utils/prefs/schedule';
import { syncFeedAutomationToNative } from '../utils/prefs/feedAutomation';
import { initHistory } from '../utils/history';
import { endPrivateSiteChoices, privateSession } from '../utils/browser/privateSession';
import { startUpdates } from '../utils/update';
import { useSubtitleRequests } from '../components/subtitles/useSubtitleRequests';
import { installGlobalHandler, setCurrentRoute } from '../utils/crashLog';
import { watchRollup } from '../utils/stats';
import { UiTraceHost } from '../components/debug/UiTraceHost';
import { DebugActionHost } from '../components/debug/DebugActionHost';

// Every haptic verb also plays its sound (utils/sounds). Silent until sound files are listed in utils/sounds/registry.ts.
setHapticListener(playSoundForVerb);

// Record uncaught JS errors on this phone, then let React Native handle them as before.
installGlobalHandler();

/** A route crash anywhere keeps the tab bar only if the tab has its own boundary; this one is the last resort. */
export { ErrorBoundary } from '../components/ErrorScreen';

/**
 * A cold deep link (share, notification, maglev://) starts the stack at the link's screen. `anchor` puts the
 * tab shell underneath it, so Back lands on Transfers with the tab bar instead of leaving the app.
 * (expo-router build/layoutAnchor.js: `unstable_settings.anchor`; `initialRouteName` is the deprecated name.)
 */
export const unstable_settings = { anchor: '(tabs)' };

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Safety net: if init never settles, stop waiting on the splash and show the engine error. */
const ENGINE_RESOLVE_TIMEOUT_MS = 15000;

/**
 * Screens a launch link can open that call the engine as soon as they mount (a shared magnet or
 * .torrent, a shared web link, a notification's torrent, the Quick card's or the queue notification's choose-videos). Launched straight into one of these, the
 * app waits for the engine as before instead of painting the cached shell, so the link is handled
 * once the engine can answer rather than failing with "Engine not started" (the bridge does not
 * queue calls made before start).
 */
const ENGINE_FIRST_ROUTE = /^\/(add-torrent|add-links|add-download|download-options|choose-videos|torrent\/|download\/)/;

/** Runs the subtitle requests. Renders nothing; does no work while there are none. */
function SubtitleRequestRunner() {
  useSubtitleRequests();
  return null;
}

/** Renders nothing. Keeps its own telemetry subscription so the navigator doesn't re-render on every tick. */
function VideoSiteRefresher() {
  useVideoSiteRefresh();
  return null;
}

function AppNavigation() {
  useShareColorSync();
  const { colors, dark, expressive } = useTheme();
  const { tablet, width: windowWidth } = useResponsive();
  // With the settings list beside the page, a slide would carry the list along too, so it fades.
  const settingsMove = expressive && tablet && windowWidth >= 900 ? ('fade' as const) : ('slide_from_right' as const);
  // Animations off (app or phone) also means no screen slides.
  const reduce = useReduceMotion();
  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      contentStyle: { backgroundColor: colors.bg },
      // Android duration is fixed by the animation XML (animationDuration is iOS-only in react-native-screens 4.30).
      // 'ios_from_right' is directional and uses config_shortAnimTime (~200 ms); 'slide_from_right' uses config_mediumAnimTime (~400 ms).
      animation: reduce ? ('none' as const) : ('ios_from_right' as const),
      gestureEnabled: true,
    }),
    [colors.bg, reduce],
  );
  const { settings } = useSettings();
  const { engineStatus, hasCachedList } = useEngineStatus();
  const [timedOut, setTimedOut] = useState(false);
  // Decided once, from the route the app was launched into: a later link must never unmount the shell.
  const pathname = usePathname();
  useEffect(() => setCurrentRoute(pathname ?? ''), [pathname]);
  const [launchNeedsEngine] = useState(() => ENGINE_FIRST_ROUTE.test(pathname ?? ''));

  // The bridge reports 'starting' until init settles to 'ready' or 'unavailable'.
  const starting = engineStatus.kind === 'starting';
  // UI spec S10.3: an onboarded user with a saved list (even an empty one) sees it at once while the
  // engine starts; EngineProvider starts the engine right after that first frame.
  const cachedBoot = starting && !timedOut && settings.onboarded && hasCachedList && !launchNeedsEngine;
  const resolved = !starting || timedOut || cachedBoot;

  useEffect(() => {
    if (!starting) return;
    const t = setTimeout(() => setTimedOut(true), ENGINE_RESOLVE_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [starting]);

  useEffect(() => {
    if (resolved) SplashScreen.hideAsync().catch(() => {}).finally(nativeSplashGone);
  }, [resolved]);

  // Sound players are made ahead, after the splash, so the first tap is heard at once.
  useEffect(() => {
    const t = setTimeout(preloadSounds, 2500); // design-exception: after the splash
    return () => clearTimeout(t);
  }, []);

  // H4 cold start: open history, then wipe or prune. Never blocks render; the History screen waits on it itself.
  useEffect(() => {
    initHistory().catch(() => {});
    // A private session that was killed leaves its host list behind: wipe those cookies now.
    void privateSession.wipe();
    // Site choices from that session go back as they were too.
    endPrivateSiteChoices();
  }, []);

  // Stats rollup: once when the app comes back and the local month has changed since the last one.
  useEffect(() => watchRollup(), []);

  // Push the saved schedule and feed rules to Kotlin once the engine is up.
  const engineReady = engineStatus.kind === 'ready';
  useEffect(() => {
    if (!engineReady) return;
    void syncScheduleToNative();
    void syncFeedAutomationToNative();
  }, [engineReady]);

  // In-app updates: the daily check when the app becomes active, and the download and install triggers.
  useEffect(() => {
    if (!engineReady) return;
    return startUpdates();
  }, [engineReady]);

  // Native splash stays up (see preventAutoHideAsync); render the background only, no navigator, until resolved.
  if (!resolved) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const unavailable = engineStatus.kind === 'unavailable' || (starting && !cachedBoot);
  const onboarding = !unavailable && !settings.onboarded;
  const main = !unavailable && settings.onboarded;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <NavigationBarSync />
      <UiTraceHost />
      <DebugActionHost />
      <MobileAskHost />
      {main ? <VideoSiteRefresher /> : null}
      <Stack
        screenOptions={({ route }) => (route.name.startsWith('settings/') ? { ...screenOptions, animation: reduce ? ('none' as const) : settingsMove } : screenOptions)}
        // A pushed screen keeps a reading width on a tablet. The tab shell and the settings pages lay out the width themselves.
        {...(expressive && tablet
          ? { screenLayout: ({ route, children }: { route: { name: string }; children: React.ReactNode }) => (route.name === '(tabs)' || route.name.startsWith('settings/') ? <>{children}</> : <ContentColumn>{children}</ContentColumn>) }
          : null)}
      >
        <Stack.Protected guard={unavailable}>
          <Stack.Screen name="engine-error" options={{ gestureEnabled: false, animation: 'none' }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarding}>
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: reduce ? 'none' : 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={main}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="add-torrent"
            options={{
              presentation: 'modal',
              animation: reduce ? 'none' : 'slide_from_bottom',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="torrent/[id]"
            options={{
              animation: reduce ? 'none' : 'ios_from_right',
              gestureEnabled: true,
              headerShown: false,
            }}
          />
          {/* The page of a link download, registered like the torrent page. */}
          <Stack.Screen
            name="download/[id]"
            options={{
              animation: reduce ? 'none' : 'ios_from_right',
              gestureEnabled: true,
              headerShown: false,
            }}
          />
          {/* The page of a torrent sent to a debrid service. */}
          <Stack.Screen
            name="debrid/[id]"
            options={{
              animation: reduce ? 'none' : 'ios_from_right',
              gestureEnabled: true,
              headerShown: false,
            }}
          />
          {/*
            Every other route is declared here too, with the Stack defaults. A route left out of every
            guard is never guarded, and expo-router sends a blocked launch to the first unguarded route
            in file order (not this order): on a fresh install that opened the browser instead of
            onboarding (0.12). scripts/test-route-guards.js keeps every route inside a guard.
          */}
          <Stack.Screen name="add-download" />
          <Stack.Screen name="add-links" />
          <Stack.Screen name="spotify-import" />
          <Stack.Screen name="scan-qr" options={{ animation: reduce ? 'none' : 'fade' }} />
          <Stack.Screen name="choose-videos" />
          <Stack.Screen name="download-options" />
          <Stack.Screen name="browser" />
          <Stack.Screen name="browser-history" />
          <Stack.Screen name="browser-bookmarks" />
          <Stack.Screen name="clipboard-history" />
          <Stack.Screen name="download-presets" />
          <Stack.Screen name="site-download-rules" />
          <Stack.Screen name="filename-templates" />
          <Stack.Screen name="queue-profiles" />
          <Stack.Screen name="up-next" />
          <Stack.Screen name="link-inspector" />
          <Stack.Screen name="download-export" />
          <Stack.Screen name="quick-actions" />
          <Stack.Screen name="free-space" />
          <Stack.Screen name="settings/about" />
          <Stack.Screen name="settings/profile" />
          <Stack.Screen name="settings/medals" />
          <Stack.Screen name="settings/assistant" />
          <Stack.Screen name="settings/backup" />
          <Stack.Screen name="settings/browser" />
          <Stack.Screen name="settings/browser-ad-sites" />
          <Stack.Screen name="settings/browser-blocked-popups" />
          <Stack.Screen name="settings/browser-blocked-popups-site" />
          <Stack.Screen name="settings/browser-blocking" />
          <Stack.Screen name="settings/browser-blocklists" />
          <Stack.Screen name="settings/browser-general" />
          <Stack.Screen name="settings/browser-more" />
          <Stack.Screen name="settings/browser-popup-sites" />
          <Stack.Screen name="settings/browser-privacy" />
          <Stack.Screen name="settings/browser-site-list" />
          <Stack.Screen name="settings/browser-site-rules" />
          <Stack.Screen name="settings/browser-start" />
          <Stack.Screen name="settings/debrid" />
          <Stack.Screen name="settings/developer" />
          <Stack.Screen name="settings/downloads" />
          <Stack.Screen name="settings/feeds" />
          <Stack.Screen name="settings/interface" />
          <Stack.Screen name="settings/interface-waves" />
          <Stack.Screen name="settings/licenses" />
          <Stack.Screen name="settings/network" />
          <Stack.Screen name="settings/network-advanced" />
          <Stack.Screen name="settings/notifications" />
          <Stack.Screen name="settings/opensubtitles" />
          <Stack.Screen name="settings/power" />
          <Stack.Screen name="settings/scheduling" />
          <Stack.Screen name="settings/search-providers" />
          <Stack.Screen name="settings/speed" />
          <Stack.Screen name="settings/storage" />
          <Stack.Screen name="settings/saved-folders" />
          <Stack.Screen name="settings/subtitle-languages" />
          <Stack.Screen name="settings/sounds" />
          <Stack.Screen name="settings/subtitle-sources" />
          <Stack.Screen name="settings/subtitles" />
          <Stack.Screen name="settings/tips" />
          <Stack.Screen name="settings/guide" />
          <Stack.Screen name="settings/updates" />
          <Stack.Screen name="settings/video-sites" />
          <Stack.Screen name="settings/video-sites-sign-in" />
          <Stack.Screen name="settings/announcements" />
          <Stack.Screen name="settings/whats-new" />
          <Stack.Screen name="settings/watch" />
          <Stack.Screen name="stats" />
        </Stack.Protected>
      </Stack>
      <NavigationBarBackdrop />
      {main ? <SubtitleRequestRunner /> : null}
      {main ? <NoticeHost /> : null}
      {main ? <StarPrompt /> : null}
      {main ? <UpdatePrompt /> : null}
      {main ? <HighlightSheet /> : null}
      {/* After HighlightSheet: its effect must be listening before a waiting link is taken. */}
      {main ? <ShareHandoff /> : null}
    </>
  );
}

/** The app's own Animations switch reaches every reanimated animation, not only the phone's setting. */
function AppMotion() {
  return <ReducedMotionConfig mode={useReduceMotion() ? ReduceMotion.Always : ReduceMotion.System} />;
}

export default function RootLayout() {
  // A build embeds the fonts (expo-font plugin in app.json); Expo Go does not, so register any that are missing first.
  // The native splash stays up meanwhile; AppNavigation hides it once the engine resolves.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    void ensureFonts().then(() => setFontsReady(true));
  }, []);
  const [splashDone, setSplashDone] = useState(false);
  if (!fontsReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SettingsProvider>
          <ThemeM3Provider>
            <ThemeProvider>
              <EngineProvider>
                <AppNavigation />
                <AppMotion />
                {splashDone ? null : <AnimatedSplash onDone={() => setSplashDone(true)} />}
              </EngineProvider>
            </ThemeProvider>
          </ThemeM3Provider>
        </SettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
