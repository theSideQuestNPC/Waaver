import React, { useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { spacing, type } from '../../constants/theme';
import { TITLE_FONT } from '../../constants/fontStyles';

/**
 * The large top bar of the Waves home: the app name big, a live status line under it, and the action buttons on the right.
 * It sits at the top of the list and scrolls away with it, so it never covers a wave.
 */
export function WavesTopBar({ title, status, color, children }: { title: string; status: string; color: string; children: React.ReactNode }) {
  const s = useMemo(() => makeStyles(), []);
  // The title grows and shrinks with the screen: 48 at 320 wide, 52 at 375, up to 72 on a tablet.
  const { width } = useWindowDimensions();
  const size = Math.round(Math.max(40, Math.min(72, width * 0.14))); // design-exception: title size follows the screen width
  return (
    <View style={s.row}>
      <View style={s.titles}>
        <Text style={[s.title, { color, fontSize: size, lineHeight: Math.round(size * 1.15) }]} numberOfLines={1}>{title}</Text>
        <Text style={[s.status, { color }]} numberOfLines={1}>{status}</Text>
      </View>
      <View style={s.actions}>{children}</View>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingLeft: spacing.xl, paddingRight: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
    titles: { flex: 1, minWidth: 0, paddingBottom: 4 }, // design-exception: lines the status up with the button row
    title: { fontFamily: TITLE_FONT, letterSpacing: 0.5 }, // design-exception: large top bar title in Anton: tall and tightly set; its size follows the screen width
    status: { ...type.bodyStrong, fontSize: 14, opacity: 0.9 }, // design-exception: status line 14
    actions: { flexDirection: 'row', alignItems: 'center' },
  });
