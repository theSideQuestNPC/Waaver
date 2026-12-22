import React from 'react';
import { StyleSheet, View } from 'react-native';
import { RESPONSIVE } from '../../constants/layoutM3';

/**
 * Holds a screen in a centred column on a tablet, so lists and cards keep a readable width and the page colour fills
 * the sides. Wrap only on a tablet: on a phone the screen already uses the whole width.
 */
export function ContentColumn({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.outer}>
      <View style={styles.column}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: RESPONSIVE.contentMax },
});
