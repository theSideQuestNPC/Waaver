import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useReduceMotion } from '../motion/useReduceMotion';
import { WaaverIcon } from '../WaaverIcon';

const HEIGHT = 104; // design-exception: arc card height from the sheet's flight card
const KNOB = 36; // design-exception: knob that rides the arc
const SAMPLES = 48; // design-exception: points used to turn progress into a position on the curve

export interface ArcProgressProps {
  /** 0 to 1. */
  progress: number;
  /** The part already done. */
  color: string;
  /** The part still to do, at low strength. */
  track: string;
  /** The knob that rides the arc. */
  knobFill: string;
  knobIcon: string;
}

/**
 * A curved progress line like the sheet's flight card: the finished part is solid, the rest is faint, and a round knob
 * with the download arrow sits where the transfer is. It eases to each new value; with reduce motion it jumps.
 */
export function ArcProgress({ progress, color, track, knobFill, knobIcon }: ArcProgressProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const anim = useRef(new Animated.Value(p)).current;
  const [shown, setShown] = useState(p);

  useEffect(() => {
    const id = anim.addListener(({ value }) => setShown(value));
    return () => anim.removeListener(id);
  }, [anim]);
  useEffect(() => {
    if (reduce) anim.setValue(p);
    else Animated.timing(anim, { toValue: p, duration: 450, useNativeDriver: false }).start(); // design-exception: eases between engine updates
  }, [p, reduce, anim]);

  const geo = useMemo(() => {
    const padX = KNOB / 2;
    const x0 = padX;
    const x1 = Math.max(padX + 1, width - padX);
    const y = HEIGHT - KNOB / 2 - 4;
    const cx = (x0 + x1) / 2;
    const cy = -HEIGHT * 0.5; // the control point pulls the curve up
    const at = (t: number) => ({
      x: (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1,
      y: (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * y,
    });
    // Length along the curve at each sample, so the knob and the solid part agree.
    const pts = Array.from({ length: SAMPLES + 1 }, (_, i) => at(i / SAMPLES));
    const cum: number[] = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    return { d: `M ${x0} ${y} Q ${cx} ${cy} ${x1} ${y}`, pts, cum, total: cum[cum.length - 1] };
  }, [width]);

  const target = shown * geo.total;
  let k = 0;
  while (k < geo.cum.length - 2 && geo.cum[k + 1] < target) k++;
  const seg = geo.cum[k + 1] - geo.cum[k] || 1;
  const f = Math.max(0, Math.min(1, (target - geo.cum[k]) / seg));
  const knob = { x: geo.pts[k].x + (geo.pts[k + 1].x - geo.pts[k].x) * f, y: geo.pts[k].y + (geo.pts[k + 1].y - geo.pts[k].y) * f };

  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {width > 0 ? (
        <>
          <Svg width={width} height={HEIGHT}>
            <Path d={geo.d} stroke={track} strokeWidth={5} strokeLinecap="round" fill="none" />
            <G>
              <Path
                d={geo.d}
                stroke={color}
                strokeWidth={6}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${geo.total} ${geo.total}`}
                strokeDashoffset={geo.total * (1 - shown)}
              />
            </G>
            <Circle cx={knob.x} cy={knob.y} r={KNOB / 2} fill={knobFill} />
          </Svg>
          <View style={[styles.icon, { left: knob.x - KNOB / 2, top: knob.y - KNOB / 2 }]} pointerEvents="none">
            <WaaverIcon name={knobIcon as any} size={18} color={color} />
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: HEIGHT, width: '100%' },
  icon: { position: 'absolute', width: KNOB, height: KNOB, alignItems: 'center', justifyContent: 'center' },
});
