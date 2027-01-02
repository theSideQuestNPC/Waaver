import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useReduceMotion } from './useReduceMotion';
import { useMotionPrefs } from '../../utils/prefs/motionPrefs';

/** How many items in a row wait their turn before popping in. Anything later pops in at once. */
const STAGGER_COUNT = 8;
const STAGGER_MS = 25; // design-exception: one beat between neighbouring pop-ins, short so a page is there at once

interface PopInProps {
  /** The item's place in its group. Earlier items pop in first. */
  index?: number;
  /** From below (default) or dropping in from above, for a block that hangs from the top edge. */
  from?: 'below' | 'above';
  /** Also grow from a little smaller. Off for big blocks, which would overlap their neighbours while they grow. */
  grow?: boolean;
  /** False: render at rest. Classic and reduce motion use this. */
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Pops its children into place with a spring whenever its screen comes into view: each rises into its spot and fades
 * up, one after another, so a screen fills in like a rug being rolled out. It does not replay while the screen stays
 * in view, and with reduce motion on there is no animation at all.
 */
export function PopIn({ index = 0, from = 'below', grow = true, enabled = true, style, children }: PopInProps) {
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const prefs = useMotionPrefs();
  const live = enabled && !reduce && prefs.popIn;
  const progress = useRef(new Animated.Value(live ? 0 : 1)).current;

  // Plays when the item first appears and again every time its screen comes back into focus.
  useEffect(() => {
    if (!live) {
      progress.setValue(1);
      return undefined;
    }
    if (!focused) return undefined;
    progress.setValue(0);
    const wait = index < STAGGER_COUNT ? index * STAGGER_MS : 0;
    const run = Animated.sequence([Animated.delay(wait), Animated.spring(progress, { toValue: 1, damping: 20, stiffness: 320, mass: 0.7, useNativeDriver: true })]);
    run.start();
    return () => run.stop();
    // Runs on focus only; the index and enabled flag are read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, live]);

  const rise = from === 'above' ? -16 : 16; // design-exception: how far the pop-in travels
  return (
    <Animated.View
      // With motion off the resting look is set outright: stopping a native animation can write 0 back over setValue(1),
      // which left whole screens invisible.
      style={!live ? [style, { opacity: 1, transform: [] }] : [
        style,
        {
          opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) },
            ...(grow ? [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] : []),
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
