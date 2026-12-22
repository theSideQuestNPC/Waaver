import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useTheme } from '../../context/ThemeContext';
import { haptic } from '../../constants/haptics';
import { hexToHsv, hsvToHex, type Hsv } from '../../utils/color';
import { WHEEL_BLACK, WHEEL_WHITE, hueCss } from '../brand/wheelColors';

const SLICES = 72; // design-exception: wedges that make the hue ring look smooth
const WHEEL_MAX = 280; // design-exception: widest the wheel gets
const KNOB = 28; // design-exception: wheel knob
const BAR_H = 40; // design-exception: brightness bar
const BAR_KNOB = 32; // design-exception: bar knob
const POP = { damping: 14, stiffness: 420, mass: 0.6 }; // design-exception: knob press spring

interface Props {
  /** The colour as #RRGGBB. */
  value: string;
  onChange: (hex: string) => void;
}

function wedge(cx: number, cy: number, r: number, from: number, to: number) {
  const a = (from * Math.PI) / 180;
  const b = (to * Math.PI) / 180;
  const x1 = cx + r * Math.cos(a);
  const y1 = cy + r * Math.sin(a);
  const x2 = cx + r * Math.cos(b);
  const y2 = cy + r * Math.sin(b);
  return `M${cx} ${cy}L${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z`;
}

/**
 * A colour wheel: touch or drag the ring for the hue (angle) and the saturation (distance from the middle), and the
 * bar under it for the brightness. It reports #RRGGBB. The wheel is drawn with SVG wedges; no image is shipped.
 */
export function ColorWheel({ value, onChange }: Props) {
  const { colors } = useTheme();
  const [size, setSize] = useState(0);
  // The wheel works in hue/saturation/value; the stored colour is hex, so a hex round-trips through here only when it
  // changes from outside (a swatch, a preset). Dragging keeps its own hsv so grey and black do not lose their hue.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const heard = useRef(value);
  if (value.toUpperCase() !== heard.current.toUpperCase()) {
    heard.current = value;
    const next = hexToHsv(value);
    // Keep the hue the person chose when the new colour has none (white, grey, black).
    setHsv(next.s < 0.02 || next.v < 0.02 ? { h: hsv.h, s: next.s, v: next.v } : next);
  }
  const live = useRef(hsv);
  live.current = hsv;

  const push = useCallback(
    (next: Hsv) => {
      live.current = next;
      setHsv(next);
      const hex = hsvToHex(next);
      heard.current = hex;
      onChange(hex);
    },
    [onChange],
  );

  const onLayout = (e: LayoutChangeEvent) => setSize(Math.min(WHEEL_MAX, Math.floor(e.nativeEvent.layout.width)));
  const r = size / 2;
  const wheelDown = useSharedValue(0);
  const barDown = useSharedValue(0);

  const fromWheel = useCallback(
    (x: number, y: number) => {
      if (size <= 0) return;
      const dx = x - r;
      const dy = y - r;
      const dist = Math.min(Math.hypot(dx, dy) / r, 1);
      let h = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (h < 0) h += 360;
      const next = { h, s: dist, v: live.current.v === 0 ? 1 : live.current.v };
      if (Math.abs(next.h - live.current.h) > 24 && dist < 0.08) return; // the middle has no hue: keep the old one
      push(next);
    },
    [push, r, size],
  );
  const wheelPan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: (e) => {
      wheelDown.value = withSpring(1, POP);
      haptic('tap');
      fromWheel(e.x, e.y);
    },
    onUpdate: (e) => fromWheel(e.x, e.y),
    onFinalize: () => {
      wheelDown.value = withSpring(0, POP);
    },
  });

  const fromBar = useCallback(
    (x: number) => {
      if (size <= 0) return;
      const v = Math.min(Math.max((x - BAR_KNOB / 2) / (size - BAR_KNOB), 0), 1);
      push({ ...live.current, v });
    },
    [push, size],
  );
  const barPan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: (e) => {
      barDown.value = withSpring(1, POP);
      fromBar(e.x);
    },
    onUpdate: (e) => fromBar(e.x),
    onFinalize: () => {
      barDown.value = withSpring(0, POP);
    },
  });

  const slices = useMemo(() => {
    const out: React.ReactElement[] = [];
    if (size <= 0) return out;
    const step = 360 / SLICES;
    for (let i = 0; i < SLICES; i++) {
      // A hair of overlap so no seam shows between wedges.
      out.push(<Path key={i} d={wedge(r, r, r, i * step, (i + 1) * step + 0.6)} fill={hueCss(i * step + step / 2)} />);
    }
    return out;
  }, [r, size]);

  const angle = (hsv.h * Math.PI) / 180;
  const knobX = r + Math.cos(angle) * hsv.s * r - KNOB / 2;
  const knobY = r + Math.sin(angle) * hsv.s * r - KNOB / 2;
  const current = hsvToHex(hsv);
  const full = hsvToHex({ ...hsv, v: 1 });
  const wheelKnob = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.25 * wheelDown.value }] }));
  const barKnob = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.2 * barDown.value }] }));
  const barX = hsv.v * (size - BAR_KNOB);

  return (
    <View style={styles.root} onLayout={onLayout} accessible accessibilityLabel={`Colour wheel. Current colour ${current}.`}>
      {size > 0 ? (
        <>
          <GestureDetector gesture={wheelPan} touchAction="none">
            <View style={{ width: size, height: size, alignSelf: 'center' }}>
              <Svg width={size} height={size}>
                <Defs>
                  <RadialGradient id="sat" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={WHEEL_WHITE} stopOpacity={1} />
                    <Stop offset="1" stopColor={WHEEL_WHITE} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                {slices}
                <Rect x={0} y={0} width={size} height={size} fill="url(#sat)" rx={r} />
              </Svg>
              {/* Dims the wheel as the brightness drops, so what you see is what you will get. */}
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, backgroundColor: WHEEL_BLACK, opacity: 1 - hsv.v }]} />
              <Animated.View
                pointerEvents="none"
                style={[styles.knob, { left: knobX, top: knobY, backgroundColor: current, borderColor: colors.bg }, wheelKnob]}
              />
            </View>
          </GestureDetector>
          <GestureDetector gesture={barPan} touchAction="none">
            <View style={{ width: size, height: BAR_H, alignSelf: 'center', marginTop: 20 }}>
              <Svg width={size} height={BAR_H}>
                <Defs>
                  <LinearGradient id="val" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor={WHEEL_BLACK} />
                    <Stop offset="1" stopColor={full} />
                  </LinearGradient>
                </Defs>
                <Rect x={0} y={4} width={size} height={BAR_H - 8} rx={(BAR_H - 8) / 2} fill="url(#val)" />
              </Svg>
              <Animated.View
                pointerEvents="none"
                style={[styles.barKnob, { left: barX, top: (BAR_H - BAR_KNOB) / 2, backgroundColor: current, borderColor: colors.bg }, barKnob]}
              />
            </View>
          </GestureDetector>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch' },
  knob: { position: 'absolute', width: KNOB, height: KNOB, borderRadius: KNOB / 2, borderWidth: 4 }, // design-exception: knob ring
  barKnob: { position: 'absolute', width: BAR_KNOB, height: BAR_KNOB, borderRadius: BAR_KNOB / 2, borderWidth: 4 }, // design-exception: knob ring
});
