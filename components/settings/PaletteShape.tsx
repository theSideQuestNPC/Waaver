import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { pointsFor, type SoftShapeKind } from '../expressive/SoftShape';
import { WaaverIcon } from '../WaaverIcon';

/** A shape cut along its middle and then its lower half: the outline's points start at three o'clock and run clockwise. */
function thirds(kind: SoftShapeKind): [string, string, string] {
  const p = pointsFor(kind).split(' ');
  const quarter = p.length / 4;
  return [[...p.slice(quarter * 2), p[0]].join(' '), ['50,50', ...p.slice(quarter, quarter * 2 + 1)].join(' '), ['50,50', ...p.slice(0, quarter + 1)].join(' ')];
}

/**
 * Three colours as one shape: the first across the top, the other two sharing the bottom. Picked, the circle turns into a
 * cookie with a tick in the middle (`tick` colours, given only when picked).
 */
export function PaletteShape({ colors, size = 60, tick }: { colors: readonly [string, string, string]; size?: number; tick?: { bg: string; fg: string } }) {
  const parts = thirds(tick ? 'p9' : 'circle');
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="3 3 94 94">
        {parts.map((points, i) => (
          <Polygon key={i} points={points} fill={colors[i]} />
        ))}
      </Svg>
      {tick ? (
        <View style={styles.center}>
          <View style={{ width: size * 0.46, height: size * 0.46, borderRadius: size, backgroundColor: tick.bg, alignItems: 'center', justifyContent: 'center' }}>
            <WaaverIcon name="check" size={Math.round(size * 0.3)} color={tick.fg} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
