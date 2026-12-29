import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, radius, spacing, touch, type } from '../../constants/theme';
import { PixelIcon, PixelIconName } from '../PixelIcon';
import { WaaverIcon } from '../WaaverIcon';
import { PressableScale } from './PressableScale';

export interface RadioCardProps {
  title: string;
  description: React.ReactNode;
  icon: PixelIconName;
  /** Icon colour. Defaults to the muted text colour. */
  iconColor?: string;
  selected: boolean;
  onPress: () => void;
  /** Dashed, transparent card that fades when not selected (the Skip option). */
  dashed?: boolean;
  /** Small node shown after the title (for example the First chip). */
  titleAccessory?: React.ReactNode;
  accessibilityLabel?: string;
  /** A drawn picture of the choice, shown under the text. It should hide itself from screen readers. */
  preview?: React.ReactNode;
  testID?: string;
  /** Expressive: which role the card turns when selected (0 primary, 1 secondary, 2 tertiary). */
  tone?: number;
  /** Expressive: a quiet list row. Only the chosen one is filled, softly, with a small radio dot. */
  clean?: boolean;
}

/**
 * Option card with a square pixel radio: 32 px icon box, mono title, body description.
 * Selected state uses the `selBorder` and `selBg` tokens.
 */
export function RadioCard({
  title,
  description,
  icon,
  iconColor,
  selected,
  onPress,
  dashed,
  titleAccessory,
  accessibilityLabel,
  preview,
  testID,
  tone = 0,
  clean,
}: RadioCardProps) {
  const { colors, expressive, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  if (expressive && roles && clean) {
    const fg = selected ? roles.aCon : roles.ink;
    return (
      <PressableScale
        onPress={onPress}
        haptic="select"
        testID={testID}
        scaleTo={0.98}
        accessibilityRole="radio"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ checked: selected, selected }}
        style={[styles.clean, selected && { backgroundColor: roles.aC }]}
      >
        <View style={[styles.cleanRadio, { borderColor: selected ? roles.aCon : roles.ink2 }]}>
          {selected ? <View style={[styles.cleanDot, { backgroundColor: roles.aCon }]} /> : null}
        </View>
        <View style={styles.main}>
          <Text style={[styles.cleanTitle, { color: fg }]}>{title}</Text>
          {description ? <Text style={[styles.xDesc, { color: selected ? fg : roles.ink2 }]}>{description}</Text> : null}
        </View>
      </PressableScale>
    );
  }
  if (expressive && roles) {
    const t = ((tone % 3) + 3) % 3;
    const pick = [{ bg: roles.a, fg: roles.aon }, { bg: roles.b, fg: roles.bon }, { bg: roles.c, fg: roles.con }][t];
    const bg = selected ? pick.bg : roles.s2;
    const fg = selected ? pick.fg : roles.ink;
    const sub = selected ? pick.fg : roles.ink2;
    return (
      <PressableScale
        onPress={onPress}
        haptic="select"
        testID={testID}
        scaleTo={0.98}
        accessibilityRole="radio"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ checked: selected, selected }}
        style={[styles.xCard, { backgroundColor: bg }, t === 1 && styles.xCornerB, t === 2 && styles.xCornerC, dashed && !selected && styles.faded]}
      >
        <View style={styles.xRow}>
          <View style={styles.main}>
            <View style={styles.titleRow}>
              <Text style={[styles.xTitle, { color: fg }]}>{title}</Text>
              {titleAccessory}
            </View>
            {description ? <Text style={[styles.xDesc, { color: sub }]}>{description}</Text> : null}
          </View>
          <View style={[styles.xRadio, selected ? { backgroundColor: roles.pill } : { borderWidth: 2, borderColor: roles.ink2 }]}>
            {selected ? <WaaverIcon name="check" size={22} color={roles.pillOn} /> : null}
          </View>
        </View>
        {preview}
      </PressableScale>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      haptic="select"
      testID={testID}
      scaleTo={0.99}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ checked: selected, selected }}
      style={[styles.card, dashed && styles.dashed, selected && styles.selected]}
    >
      <View style={styles.top}>
        <View style={styles.iconBox}>
          <PixelIcon name={icon} size={20} color={iconColor ?? colors.textMuted} />
        </View>
        <View style={[styles.main, dashed && !selected && styles.faded]}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{title}</Text>
            {titleAccessory}
          </View>
          <Text style={styles.desc}>{description}</Text>
        </View>
        <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <View style={styles.dot} /> : null}</View>
      </View>
      {preview}
    </PressableScale>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      gap: spacing.md,
      justifyContent: 'center',
      minHeight: 64,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      backgroundColor: c.bg,
    },
    xCard: { minHeight: 72, borderRadius: 30, borderTopLeftRadius: 30, paddingVertical: 12, paddingLeft: 18, paddingRight: 12, justifyContent: 'center', gap: spacing.sm }, // design-exception: sheet quality card 72 high, radius 30
    xCornerB: { borderTopLeftRadius: 10 }, // design-exception: sheet quality card squared corner
    xCornerC: { borderTopRightRadius: 10 }, // design-exception: sheet quality card squared corner
    xRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    xTitle: { ...type.heading, fontSize: 18, lineHeight: 22 }, // design-exception: sheet quality title 18/800
    xDesc: { ...type.mono, fontSize: type.size.xs, marginTop: 4 },
    clean: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: 64, borderRadius: 20, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
    cleanRadio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, // design-exception: M3 radio
    cleanDot: { width: 12, height: 12, borderRadius: 6 }, // design-exception: M3 radio dot
    cleanTitle: { ...type.bodyStrong },
    xRadio: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    dashed: { borderStyle: 'dashed', backgroundColor: 'transparent' },
    selected: { borderStyle: 'solid', borderColor: c.selBorder, backgroundColor: c.selBg },
    iconBox: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.sm,
    },
    main: { flex: 1, minWidth: touch.min, minHeight: touch.min - 20 },
    faded: { opacity: 0.7 },
    titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
    title: { ...type.monoBold, fontSize: type.size.md, color: c.text },
    desc: { ...type.body, fontSize: type.size.sm, lineHeight: 17, color: c.textMuted, marginTop: spacing.xs },
    radio: {
      width: 18,
      height: 18,
      borderWidth: 2,
      borderColor: c.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioOn: { borderColor: c.accent },
    dot: { width: 8, height: 8, backgroundColor: c.accent },
  });
