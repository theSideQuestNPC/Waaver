import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { washHex } from '../../constants/expressivePalette';
import { alpha, spacing, type } from '../../constants/theme';
import { PressableScale } from '../ui/PressableScale';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';
import { nearWater } from './SailStrip';
import { useGround } from './Scene';

const STUB_H = 92; // design-exception: ticket stub height
const BITE = 12; // design-exception: radius of the ticket's side bites
const CORNER = 36; // design-exception: same corners as the pager
const PAD = spacing.sm;
/** How far the sea fades down into the stub. */
const SPILL = 24; // design-exception: overlay only, and deeper than a bite

export interface TicketAction {
  label: string;
  icon: WaaverIconName;
  run: () => void;
}

export interface TicketStubProps {
  /** Pause all or Resume all. Null when there is nothing to pause or resume. */
  action: TicketAction | null;
  /** Start the link on the clipboard. */
  paste: TicketAction;
  /** The ticket's paper and ink, and the page behind it (for the bites). */
  paper: string;
  ink: string;
  page: string;
}

/** The bottom of the Waves ticket: one flat stub past the perforation, with a button on each half. */
export function TicketStub({ action, paste, paper, ink, page }: TicketStubProps) {
  const ground = useGround(ink);
  const [width, setWidth] = useState(0);
  const button = (a: TicketAction, end: boolean) => (
    <PressableScale containerStyle={styles.half} style={styles.half} onPress={a.run} haptic="tap" accessibilityRole="button" accessibilityLabel={a.label}>
      <View style={[styles.press, end && styles.pressEnd]}>
        <View style={styles.title}>
          <WaaverIcon name={a.icon} size={22} color={ink} />
          <Text style={[type.heading, styles.label, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{a.label}</Text>
        </View>
      </View>
    </PressableScale>
  );

  return (
    <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      <View style={[styles.stub, width > 0 ? null : { backgroundColor: paper }]}>
        {width > 0 ? (
          <Svg width={width} height={STUB_H} style={styles.sheet}>
            <Path d={`M0 ${BITE}A${BITE} ${BITE} 0 0 0 ${BITE} 0H${width - BITE}A${BITE} ${BITE} 0 0 0 ${width} ${BITE}V${STUB_H - CORNER}A${CORNER} ${CORNER} 0 0 1 ${width - CORNER} ${STUB_H}H${CORNER}A${CORNER} ${CORNER} 0 0 1 0 ${STUB_H - CORNER}Z`} fill={paper} />
          </Svg>
        ) : null}
        {button(paste, false)}
        {action ? <View style={[styles.split, { backgroundColor: alpha(ink, 0.3) }]} /> : null}
        {action ? button(action, true) : null}
      </View>
      {width > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {/* The sea carries on over the perforation and fades out below it, going round the two bites. */}
          <Svg width={width} height={SPILL} style={styles.sheet}>
            <Defs>
              <LinearGradient id="stub-sea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={nearWater(paper, ground)} />
                <Stop offset="1" stopColor={nearWater(paper, ground)} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`M${BITE} 0H${width - BITE}A${BITE} ${BITE} 0 0 0 ${width} ${BITE}V${SPILL}H0V${BITE}A${BITE} ${BITE} 0 0 0 ${BITE} 0Z`} fill="url(#stub-sea)" />
          </Svg>
          <Svg width={width} height={8} style={styles.edge}>
            <Path d={`M${BITE * 2} 4L${width - BITE * 2} 4`} stroke={washHex(paper, 1)} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="7 7" />
          </Svg>
          {/* The ticket's half of the bites; the stub carries its own. */}
          <View style={[styles.bite, styles.biteLeft, { backgroundColor: page }]} />
          <View style={[styles.bite, styles.biteRight, { backgroundColor: page }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stub: { flexDirection: 'row', height: STUB_H, paddingHorizontal: PAD },
  sheet: { position: 'absolute', left: 0, top: 0 },
  edge: { position: 'absolute', left: 0, top: -4 }, // design-exception: centred on the perforation
  bite: { position: 'absolute', top: -BITE, width: BITE * 2, height: BITE, borderTopLeftRadius: BITE, borderTopRightRadius: BITE },
  biteLeft: { left: -BITE },
  biteRight: { right: -BITE },
  half: { flex: 1 },
  press: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.md },
  pressEnd: { alignItems: 'flex-end' },
  split: { width: 2, borderRadius: 1, marginVertical: spacing.xl },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontSize: 20, lineHeight: 26, flexShrink: 1 }, // design-exception: ticket stub title
});
