import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, alpha, motion } from '../../constants/theme';
import { WaaverIcon } from '../WaaverIcon';
import { animateTo, useReduceMotion } from '../motion';
import { haptic } from '../../constants/haptics';
import { playSound, soundNext } from '../../utils/sounds';
import { useDebugSwitch } from '../../utils/debug/debugControls';
import { useFocusRing } from './useFocusRing';

export interface ToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
  /** Skip the built-in buzz, for a switch that decides itself whether to buzz (Vibration). */
  silent?: boolean;
  testID?: string;
}

const W = 44;
const H = 26;
const KNOB = 18;
const PAD = 4;
// Expressive switch (the reference sheet): a 52 x 30 pill with a round knob that shows a check when on, a cross when off.
const EW = 52;
const EH = 30;
const EKNOB = 22;
const EPAD = 2;
const EBORDER = 2;

export function Toggle({ value, onValueChange, accessibilityLabel, disabled = false, silent = false, testID }: ToggleProps) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const reduce = useReduceMotion();
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  const { focusStyle, onFocus, onBlur } = useFocusRing({ disabled, borderRadius: expressive ? EH / 2 : 6 });
  useDebugSwitch(accessibilityLabel, value, onValueChange, disabled);

  useEffect(() => {
    animateTo(x, value ? 1 : 0, motion.duration.fast, reduce);
  }, [value, x, reduce]);

  return (
    <Pressable
      onPress={() => {
        if (silent) playSound('toggle');
        else {
          soundNext('toggle');
          haptic('select');
        }
        onValueChange(!value);
      }}
      disabled={disabled}
      focusable={!disabled}
      onFocus={onFocus}
      onBlur={onBlur}
      testID={testID}
      hitSlop={{ top: 9, bottom: 9, left: 0, right: 0 }}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      style={[styles.track, value ? styles.on : styles.off, disabled && styles.disabled, focusStyle]}
    >
      <Animated.View
        style={[
          styles.knob,
          { backgroundColor: value ? colors.onAccent : colors.textMuted },
          {
            transform: [
              { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, expressive ? EW - EKNOB - EPAD * 2 - EBORDER * 2 : W - KNOB - PAD * 2 - 2] }) },
            ],
          },
        ]}
      >
        {expressive ? (
          <WaaverIcon name={value ? 'check' : 'close'} size={14} color={value ? colors.accent : colors.surface} />
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    // Expressive: the reference switch, a 52 x 30 pill. Classic keeps its 44 x 26 switch.
    track: expressive
      ? { width: EW, height: EH, borderRadius: EH / 2, borderWidth: EBORDER, justifyContent: 'center', paddingHorizontal: EPAD } // design-exception: sheet switch geometry
      : { width: W, height: H, borderRadius: 6, borderWidth: 1, justifyContent: 'center', paddingHorizontal: PAD - 1 },
    on: { backgroundColor: c.accent, borderColor: c.accent },
    off: { backgroundColor: c.surfaceRaised, borderColor: expressive ? alpha(c.textMuted, 0.55) : c.borderStrong },
    disabled: { opacity: 0.4 },
    knob: expressive
      ? { width: EKNOB, height: EKNOB, borderRadius: EKNOB / 2, alignItems: 'center', justifyContent: 'center' } // design-exception: sheet switch knob geometry
      : { width: KNOB, height: KNOB, borderRadius: 4 },
  });
