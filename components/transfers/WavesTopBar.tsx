import React, { useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { spacing, type } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { WaaverMark } from '../brand/WaaverMark';

/**
 * The large top bar of the Waves home: the logo with no tile behind it, a live status line under it, and the action buttons on the right.
 * It sits at the top of the list and scrolls away with it, so it never covers a wave.
 */
export function WavesTopBar({ title, status, color, children }: { title: string; status: string; color: string; children: React.ReactNode }) {
  const s = useMemo(() => makeStyles(), []);
  const { roles } = useTheme();
  // The logo grows and shrinks with the screen: 44 at 320 wide, 49 at 375, up to 68 on a tablet.
  const { width } = useWindowDimensions();
  const size = Math.round(Math.max(44, Math.min(68, width * 0.13))); // design-exception: logo size follows the screen width
  return (
    <View style={s.row}>
      <View style={s.titles}>
        <View style={s.title} accessible accessibilityRole="header" accessibilityLabel={title}>
          <WaaverMark size={size} bare arrow={color} wave={color} ripple={roles?.heroAcc} />
        </View>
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
    title: { paddingTop: spacing.xs, paddingBottom: spacing.sm },
    status: { ...type.bodyStrong, fontSize: 14, opacity: 0.9 }, // design-exception: status line 14
    actions: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }, // the menu sits in the top-right corner
  });
