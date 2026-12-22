import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SplashScreen } from 'expo-router';
import { DEFAULT_ACCENT, ThemeColors, buildColors, radius, spacing, touch, type } from '../constants/theme';
import { errorScreenCopy } from '../constants/copy';
import { ICON_PATHS, ICON_VIEWBOX } from './icons.generated';
import { copyCrashReport, recordCrash } from '../utils/crashLog';
import { WaaverIcon } from './WaaverIcon';
import { SoftShape } from './expressive/SoftShape';
import { buildExpressiveRoles, type ExpressiveRoles } from '../constants/expressivePalette';
import { M3_PREF_KEYS, type ExpressivePreset } from '../constants/themeM3';
import { DISPLAY_FONT } from '../constants/fontStyles';
import { kvGet } from '../utils/prefs/kv';

/**
 * Fallback for a route that crashed. expo-router renders it in place of the route (see
 * https://docs.expo.dev/router/error-handling/), so it can run outside the app's providers:
 * it reads the system colour scheme itself and draws its own icon instead of reading the theme context.
 */
const crisp = { shapeRendering: 'crispEdges' } as object;

/** The person's saved Waaver look, read straight from storage because this screen runs outside the app's providers. */
function savedLook(scheme: 'light' | 'dark'): ExpressiveRoles | null {
  try {
    if (kvGet(M3_PREF_KEYS.themeSystem) === 'classic') return null;
    const p = kvGet(M3_PREF_KEYS.expressivePreset);
    const preset: ExpressivePreset = p === 'violet' || p === 'mono' || p === 'ocean' || p === 'lime' || p === 'sunset' || p === 'rose' || p === 'mint' || p === 'amber' || p === 'berry' ? p : 'violet';
    const m = kvGet(M3_PREF_KEYS.expressiveMode);
    const dark = m === 'dark' ? true : m === 'light' ? false : m === 'system' ? scheme === 'dark' : false;
    return buildExpressiveRoles({ preset, dark, contrast: 'standard', pureBlack: false, scheme: undefined as never, seeds: undefined as never });
  } catch {
    return null;
  }
}

export function ErrorScreen({ error, retry }: { error: Error; retry: () => void | Promise<void> }) {
  const scheme = useColorScheme();
  const roles = useMemo(() => savedLook(scheme === 'dark' ? 'dark' : 'light'), [scheme]);
  if (roles) return <ExpressiveError error={error} retry={retry} r={roles} />;
  return <ClassicError error={error} retry={retry} />;
}

/** Waaver's look: a big soft shape with a cross, one sentence, and two pills. No technical text reaches the screen. */
function ExpressiveError({ error, retry, r }: { error: Error; retry: () => void | Promise<void>; r: ExpressiveRoles }) {
  const s = useMemo(() => makeExpressiveStyles(r), [r]);
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');
  const logged = useRef<Error | null>(null);
  useEffect(() => {
    if (logged.current === error) return;
    logged.current = error;
    recordCrash(error, { source: 'boundary' });
  }, [error]);
  const onCopy = async () => setCopied((await copyCrashReport()) ? 'done' : 'failed');
  return (
    <SafeAreaView style={s.root} testID="error-screen">
      <View style={s.badge}>
        <SoftShape kind="c7" size={168} fill={r.b} />
        <View style={s.badgeIcon}><WaaverIcon name="close" size={64} color={r.bon} /></View>
      </View>
      <Text style={s.title} accessibilityRole="header">{errorScreenCopy.title}</Text>
      <Text style={s.body}>{errorScreenCopy.body}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={errorScreenCopy.reload} onPress={() => void retry()} style={({ pressed }) => [s.primary, pressed && s.pressed]}>
        <WaaverIcon name="refresh" size={22} color={r.aon} />
        <Text style={s.primaryText}>{errorScreenCopy.reload}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onCopy} style={({ pressed }) => [s.secondary, pressed && s.pressed]}>
        {copied === 'done' ? <WaaverIcon name="check" size={20} color={r.ink} /> : <WaaverIcon name="copy" size={20} color={r.ink} />}
        <Text style={s.secondaryText}>{copied === 'done' ? errorScreenCopy.copied : copied === 'failed' ? errorScreenCopy.copyFailed : errorScreenCopy.copy}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const makeExpressiveStyles = (r: ExpressiveRoles) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: r.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
    badge: { width: 168, height: 168, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md }, // design-exception: sheet error badge, enlarged for a full screen
    badgeIcon: { position: 'absolute' },
    title: { color: r.ink, fontFamily: DISPLAY_FONT, fontSize: 30, lineHeight: 34, textAlign: 'center' }, // design-exception: display title
    body: { color: r.ink2, fontSize: 16, lineHeight: 23, textAlign: 'center', marginBottom: spacing.md, maxWidth: 320 }, // design-exception: body 16
    primary: { height: 56, minWidth: 220, paddingHorizontal: 28, borderRadius: 28, backgroundColor: r.a, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, // design-exception: sheet pill 56
    primaryText: { color: r.aon, fontSize: 17, fontWeight: '700' }, // design-exception: pill label 17
    secondary: { height: 48, minWidth: 220, paddingHorizontal: 24, borderRadius: 24, backgroundColor: r.s2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, // design-exception: pill 48
    secondaryText: { color: r.ink, fontSize: 15, fontWeight: '700' }, // design-exception: pill label 15
    pressed: { transform: [{ scale: 0.97 }] },
  });

function ClassicError({ error, retry }: { error: Error; retry: () => void | Promise<void> }) {
  const scheme = useColorScheme();
  const colors = useMemo(() => buildColors(scheme === 'light' ? 'light' : 'oled', DEFAULT_ACCENT), [scheme]);
  const s = useMemo(() => makeStyles(colors), [colors]);
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');
  const logged = useRef<Error | null>(null);

  // This screen can stand in for the root layout, which is what hides the launch splash: hide it here too, or the
  // splash would stay over this screen for good.
  useEffect(() => {
    try {
      SplashScreen.hideAsync().catch(() => {});
    } catch {
      // No splash module (web, tests): nothing to hide.
    }
  }, []);

  useEffect(() => {
    if (logged.current === error) return;
    logged.current = error;
    recordCrash(error, { source: 'boundary' });
  }, [error]);

  const onCopy = async () => setCopied((await copyCrashReport()) ? 'done' : 'failed');

  return (
    <SafeAreaView style={s.root} testID="error-screen">
      <View style={s.tile}>
        <Svg width={48} height={48} viewBox={`0 0 ${ICON_VIEWBOX} ${ICON_VIEWBOX}`} {...crisp}>
          <Path d={ICON_PATHS.warning} fill={colors.danger} />
        </Svg>
      </View>
      <Text style={s.title} accessibilityRole="header">{errorScreenCopy.title}</Text>
      <Text style={s.body}>{errorScreenCopy.body}</Text>
      <Button colors={colors} label={errorScreenCopy.reload} primary onPress={() => void retry()} />
      <Button
        colors={colors}
        label={copied === 'done' ? errorScreenCopy.copied : copied === 'failed' ? errorScreenCopy.copyFailed : errorScreenCopy.copy}
        onPress={onCopy}
      />
    </SafeAreaView>
  );
}

function Button({ colors, label, onPress, primary }: { colors: ThemeColors; label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: touch.min,
        minWidth: 200,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: primary ? colors.accent : colors.border,
        backgroundColor: primary ? colors.accent : colors.surface,
      }}
    >
      <Text style={{ color: primary ? colors.onAccent : colors.text, fontSize: type.size.lg, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
    tile: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, borderRadius: radius.lg, marginBottom: spacing.sm },
    title: { color: c.text, fontSize: type.size.xxl, fontWeight: '700', textAlign: 'center' },
    body: { color: c.textMuted, fontSize: type.size.lg, lineHeight: 22, textAlign: 'center', marginBottom: spacing.md },
  });

/** The export expo-router looks for in a route file. */
export const ErrorBoundary = ErrorScreen;

export default ErrorScreen;
