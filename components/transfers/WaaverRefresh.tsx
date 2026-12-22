import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { MARK_ARROW, MARK_RIPPLE, MARK_WAVE, useMarkColors } from '../brand/WaaverMark';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../motion/useReduceMotion';

const BADGE = 64; // design-exception: refresh badge

/**
 * Shown while Waves refreshes in the Expressive look: a round badge pops in under the status bar, and inside it the
 * Waaver arrow drops onto the wave again and again. It replaces the system spinner, which is kept off screen.
 */
export function WaaverRefresh({ visible }: { visible: boolean }) {
  const { roles } = useTheme();
  const mark = useMarkColors();
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(0)).current;
  const drop = useRef(new Animated.Value(0)).current;
  const styles = useMemo(() => StyleSheet.create({ wrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 50 } }), []);

  useEffect(() => {
    Animated.spring(pop, { toValue: visible ? 1 : 0, damping: 12, stiffness: 200, mass: 0.8, useNativeDriver: true }).start();
  }, [visible, pop]);

  useEffect(() => {
    if (!visible || reduce) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drop, { toValue: 1, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true }), // design-exception: the arrow falls
        Animated.spring(drop, { toValue: 0, damping: 9, stiffness: 140, mass: 0.7, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, reduce, drop]);

  if (!roles) return null;
  const arrowY = drop.interpolate({ inputRange: [0, 1], outputRange: [-10, 4] });
  const squash = drop.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0.82] });
  return (
    <View pointerEvents="none" style={[styles.wrap, { paddingTop: insets.top + 10 }]}>
      <Animated.View
        style={{
          width: BADGE,
          height: BADGE,
          borderRadius: BADGE / 2,
          backgroundColor: roles.s1,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pop,
          transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }, { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }],
        }}
      >
        <View style={{ width: 40, height: 40 }}>
          <Animated.View style={{ position: 'absolute', width: 40, height: 40, transform: [{ scaleY: squash }] }}>
            <Svg width={40} height={40} viewBox="0 0 512 512">
              <Path d={MARK_WAVE} stroke={mark.wave} strokeWidth={60} strokeLinecap="round" fill="none" />
              <Path d={MARK_RIPPLE} stroke={mark.wave} strokeWidth={4} strokeLinecap="round" fill="none" />
            </Svg>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', width: 40, height: 40, transform: [{ translateY: arrowY }] }}>
            <Svg width={40} height={40} viewBox="0 0 512 512">
              <Path d={MARK_ARROW} transform="rotate(5 256 190)" fill={mark.arrow} stroke={mark.arrow} strokeWidth={36} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
