import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { useEngineTelemetry } from '../../context/EngineContext';
import { ThemeColors, radius, spacing, touch, type } from '../../constants/theme';
import { haptic } from '../../constants/haptics';
import { foundTray } from '../../constants/copy';
import { PressableScale } from '../ui';
import { PixelIcon } from '../PixelIcon';
import { activeLabel, activeSummary } from './foundTransfers';

export interface ActiveDownloadChipProps {
  onPress: () => void;
}

/**
 * Bottom-right active downloads pill shown over web pages. Subscribes to telemetry locally so
 * 1 Hz download ticks do not re-render BrowserScreen, mounted WebViews, or closed sheets.
 */
export const ActiveDownloadChip = React.memo(function ActiveDownloadChip({ onPress }: ActiveDownloadChipProps) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { downloads } = useEngineTelemetry();
  const active = useMemo(() => activeSummary(downloads), [downloads]);

  if (!active) return null;

  const label = activeLabel(active);
  if (expressive) {
    return (
      <PressableScale
        onPress={() => {
          haptic('select');
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={foundTray.downloadingLabel(label)}
        style={styles.pill}
      >
        <View style={styles.ring}>
          <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
            <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.onAccent} strokeOpacity={0.28} strokeWidth={3} fill="none" />
            <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.onAccent} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${(LEN * (active.percent ?? 25)) / 100} ${LEN}`} rotation={-90} origin={`${RING / 2}, ${RING / 2}`} />
          </Svg>
          <PixelIcon name="download" size={16} color={colors.onAccent} />
        </View>
        <View style={styles.pillText}>
          {active.percent != null ? <Text style={styles.percent}>{`${active.percent}%`}</Text> : null}
          <Text style={styles.count} numberOfLines={1}>{foundTray.downloading(active.count)}</Text>
        </View>
      </PressableScale>
    );
  }
  return (
    <PressableScale
      onPress={() => {
        haptic('select');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={foundTray.downloadingLabel(label)}
      style={styles.activeChip}
    >
      <Text style={styles.activeText} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
});

const RING = 34;
const R = 15;
const LEN = 2 * Math.PI * R;

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    activeChip: {
      minHeight: touch.min,
      paddingHorizontal: spacing.md,
      justifyContent: 'center',
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.download,
      backgroundColor: c.surface,
      flexShrink: 1,
    },
    pill: { minHeight: touch.min, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.sm, paddingRight: spacing.md, borderRadius: 999, backgroundColor: c.accent, flexShrink: 1 },
    ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
    pillText: { flexShrink: 1 },
    percent: { ...type.bodyStrong, fontSize: type.size.md, lineHeight: 18, color: c.onAccent }, // design-exception: two lines in a 48 pill
    count: { ...type.body, fontSize: type.size.xs, lineHeight: 14, color: c.onAccent }, // design-exception: two lines in a 48 pill
    activeText: { ...type.mono, fontSize: type.size.sm, color: c.download },
  });
