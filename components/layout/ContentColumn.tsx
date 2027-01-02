import React, { createContext, useContext, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RESPONSIVE } from '../../constants/layoutM3';

const WideColumn = createContext<(wide: boolean) => void>(() => {});

/** A screen with its own two-pane layout asks for the whole width while `wide` is true. Does nothing on a phone. */
export function useWideColumn(wide: boolean) {
  const set = useContext(WideColumn);
  useEffect(() => {
    set(wide);
    return () => set(false);
  }, [set, wide]);
}

/**
 * Holds a screen in a centred column on a tablet, so lists and cards keep a readable width and the page colour fills
 * the sides. Wrap only on a tablet: on a phone the screen already uses the whole width.
 */
export function ContentColumn({ children }: { children: React.ReactNode }) {
  const [wide, setWide] = useState(false);
  return (
    <WideColumn.Provider value={setWide}>
      <View style={styles.outer}>
        <View style={[styles.column, wide && styles.wide]}>{children}</View>
      </View>
    </WideColumn.Provider>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: RESPONSIVE.contentMax },
  wide: { maxWidth: '100%' },
});
