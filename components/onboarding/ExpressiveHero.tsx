import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { WaaverMark } from '../brand/WaaverMark';
import { useReduceMotion } from '../motion/useReduceMotion';
import { useMotionPrefs } from '../../utils/prefs/motionPrefs';

const SIZE = 132; // design-exception: onboarding badge, a big expressive shape

/** A big soft shape that slowly turns, with the step's icon held still on top. The first step shows the Waaver mark instead. */
export function ExpressiveHero({ icon, shape = 'burst', mark = false, size = SIZE }: { icon?: WaaverIconName; shape?: SoftShapeKind; mark?: boolean; size?: number }) {
  const { roles } = useTheme();
  const reduce = useReduceMotion();
  const prefs = useMotionPrefs();
  const turn = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const styles = useMemo(() => StyleSheet.create({ box: { width: size, height: size, alignItems: 'center', justifyContent: 'center' }, over: { position: 'absolute' } }), [size]);

  useEffect(() => {
    if (reduce || !prefs.spin) return undefined;
    const spin = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 22000, easing: Easing.linear, useNativeDriver: true })); // design-exception: a slow constant turn
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), // design-exception: gentle float
        Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), // design-exception: gentle float
      ]),
    );
    spin.start();
    float.start();
    return () => {
      spin.stop();
      float.stop();
    };
  }, [reduce, prefs.spin, turn, bob]);

  if (!roles) return null;
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const lift = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ transform: [{ rotate }] }}>
        <SoftShape kind={shape} size={size} fill={mark ? roles.s2 : roles.a} />
      </Animated.View>
      <Animated.View style={[styles.over, { transform: [{ translateY: lift }] }]}>
        {mark ? <WaaverMark bare size={Math.round(size * 0.64)} /> : icon ? <WaaverIcon name={icon} size={Math.round(size * 0.4)} color={roles.aon} /> : null}
      </Animated.View>
    </View>
  );
}
