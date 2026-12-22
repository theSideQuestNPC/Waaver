import * as Font from 'expo-font';

/**
 * Every font the app names, loaded at run time. A development or release build embeds them (expo-font plugin in
 * app.json), but Expo Go does not, so the app registers any that are missing before it draws a screen.
 */
const FONT_FILES = {
  Silkscreen: require('@expo-google-fonts/silkscreen/400Regular/Silkscreen_400Regular.ttf'),
  SpaceMono: require('@expo-google-fonts/space-mono/400Regular/SpaceMono_400Regular.ttf'),
  SpaceMonoBold: require('@expo-google-fonts/space-mono/700Bold/SpaceMono_700Bold.ttf'),
  Inter: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
  InterMedium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
  InterSemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
  InterBold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
  InterExtraBold: require('@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf'),
  PlusJakartaSansExtraBold: require('@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf'),
  PlusJakartaSansBold: require('@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf'),
  PlusJakartaSansSemiBold: require('@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
  PlusJakartaSansMedium: require('@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf'),
  RobotoMono: require('@expo-google-fonts/roboto-mono/400Regular/RobotoMono_400Regular.ttf'),
  RobotoMonoBold: require('@expo-google-fonts/roboto-mono/700Bold/RobotoMono_700Bold.ttf'),
  Anton: require('@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf'),
  LeagueGothic: require('@expo-google-fonts/league-gothic/400Regular/LeagueGothic_400Regular.ttf'),
  DelaGothicOne: require('@expo-google-fonts/dela-gothic-one/400Regular/DelaGothicOne_400Regular.ttf'),
};

/** Resolves once every font is usable. A font that fails to load leaves the system font for that name. */
export async function ensureFonts(): Promise<void> {
  const missing = Object.entries(FONT_FILES).filter(([name]) => !Font.isLoaded(name));
  if (missing.length === 0) return;
  try {
    await Font.loadAsync(Object.fromEntries(missing));
  } catch {
    // Keep going with the system font rather than blocking the app.
  }
}
