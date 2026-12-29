import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { scanQrCopy as C } from '../constants/copy';
import { spacing, type } from '../constants/theme';
import { haptic } from '../constants/haptics';
import { clipboardRoute } from '../constants/clipboardCopy';
import { classifyQr, type QrResult } from '../utils/qrLink';
import { Button, IconButton, Screen } from '../components/ui';
import { WaaverIcon } from '../components/WaaverIcon';
import { SoftShape } from '../components/expressive/SoftShape';
import type { ExpressiveRoles } from '../constants/expressivePalette';

/**
 * The QR scanner. The camera preview shows only after the camera permission is granted. A code that holds a web link or a
 * magnet link is shown for review; Review and add opens the usual add screen, where the download is started by the person.
 * Anything else says so and offers another try. Nothing is added or started by scanning alone.
 */
export default function ScanQrScreen() {
  const router = useRouter();
  const { colors, roles } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [result, setResult] = useState<QrResult | null>(null);
  const handled = useRef(false);
  const styles = useMemo(() => makeStyles(colors.bg, colors.text, colors.textMuted), [colors]);

  const onScanned = useCallback(({ data }: { data: string }) => {
    if (handled.current) return;
    handled.current = true;
    const found = classifyQr(data);
    if (found.kind === 'unsupported') haptic('warn');
    else haptic('done');
    setResult(found);
  }, []);
  const again = useCallback(() => {
    handled.current = false;
    setResult(null);
  }, []);
  const add = useCallback(() => {
    if (!result || result.kind === 'unsupported') return;
    router.replace(clipboardRoute(result.link) as never);
  }, [result, router]);

  const goBack = useCallback(() => router.back(), [router]);

  if (!permission) return <Screen title={C.title} onBack={goBack}><View /></Screen>;

  if (!permission.granted) {
    return (
      <Screen title={C.title} onBack={goBack}>
        <View style={styles.center}>
          <SoftShape kind="burst" size={96} fill={r?.c ?? colors.accent}>
            <WaaverIcon name="qr" size={40} color={r?.con ?? colors.onAccent} />
          </SoftShape>
          <Text style={styles.heading}>{C.permissionTitle}</Text>
          <Text style={styles.body}>{permission.canAskAgain ? C.permissionBody : C.blockedBody}</Text>
          {permission.canAskAgain ? (
            <Button label={C.allow} variant="primary" size="lg" onPress={() => void requestPermission()} />
          ) : (
            <Button label={C.openSettings} variant="primary" size="lg" onPress={() => void Linking.openSettings?.()} />
          )}
        </View>
      </Screen>
    );
  }

  return (
    <View style={styles.camera}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={result ? undefined : onScanned}
      />
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <IconButton icon="close" accessibilityLabel={C.close} onPress={goBack} />
      </View>
      {!result ? (
        <View style={[styles.hintWrap, { bottom: insets.bottom + spacing.xl }]} pointerEvents="none">
          <View style={[styles.hint, { backgroundColor: r?.pill ?? colors.surfaceRaised }]}>
            <Text style={[styles.hintText, { color: r?.pillOn ?? colors.text }]}>{C.hint}</Text>
          </View>
        </View>
      ) : (
        <View style={[styles.resultWrap, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={[styles.result, { backgroundColor: r?.s1 ?? colors.surface }]}>
            <Text style={styles.heading}>{result.kind === 'unsupported' ? C.unsupportedTitle : C.foundTitle}</Text>
            <Text style={styles.body} numberOfLines={3}>
              {result.kind === 'unsupported' ? C.unsupportedBody : result.kind === 'magnet' ? C.magnet : result.host}
            </Text>
            <View style={styles.actions}>
              {result.kind !== 'unsupported' ? <Button label={C.add} variant="primary" size="lg" onPress={add} /> : null}
              <Button label={C.again} variant="secondary" size="lg" onPress={again} />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const makeStyles = (bg: string, text: string, muted: string) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl },
    heading: { ...type.heading, fontSize: type.size.xl, color: text, textAlign: 'center' },
    body: { ...type.body, fontSize: type.size.md, color: muted, textAlign: 'center' },
    camera: { flex: 1, backgroundColor: bg },
    top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.md, flexDirection: 'row' },
    hintWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.lg },
    hint: { borderRadius: 28, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }, // design-exception: hint pill 28
    hintText: { ...type.bodyStrong, fontSize: type.size.base, textAlign: 'center' },
    resultWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md },
    result: { borderRadius: 36, padding: spacing.xl, gap: spacing.md, alignItems: 'stretch' }, // design-exception: result card 36
    actions: { gap: spacing.sm, marginTop: spacing.sm },
  });
