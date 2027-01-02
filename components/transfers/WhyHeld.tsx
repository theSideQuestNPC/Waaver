import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { ActiveBlock } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';

import { queueCopy } from '../../constants/copy';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { ThemeColors, radius, spacing, type } from '../../constants/theme';
import { useMinuteTick } from '../../utils/blocks/useMinuteTick';
import { reasonsForItem, type HeldItem } from '../../utils/blocks/reasons';
import { Button } from '../ui';

export interface WhyHeldProps {
  item: HeldItem;
  blocks: readonly ActiveBlock[];
  queueLimit?: number;
  /** Runs before a setting button navigates, for example to close the sheet it sits in. */
  onNavigate?: () => void;
  /** Starts a queued item past the download limit. */
  onContinue?: () => void;
}

/** "Why it's paused": every rule that holds this item, each with the setting that changes it. */
export function WhyHeld({ item, blocks, queueLimit, onNavigate, onContinue }: WhyHeldProps) {
  const router = useRouter();
  const { colors, roles } = useTheme();
  const styles = useMemo(() => makeStyles(colors, roles), [colors, roles]);
  const now = useMinuteTick(blocks.some((b) => b.tag === 'schedule'));
  const reasons = useMemo(() => reasonsForItem(item, blocks, queueLimit, now), [item, blocks, queueLimit, now]);
  if (reasons.length === 0) return null;
  return (
    <View style={styles.wrap} testID="why-held">
      <Text style={styles.heading} accessibilityRole="header">
        Why it's paused
      </Text>
      {reasons.map((r) => (
        <View key={r.key} style={styles.item}>
          <Text style={styles.title}>{r.title}</Text>
          <Text style={styles.body}>{r.body}</Text>
          {r.key === 'queued' && onContinue ? (
            <View style={styles.action}>
              <Button label={queueCopy.continueAnyway} onPress={onContinue} />
            </View>
          ) : null}
          {r.setting ? (
            <View style={styles.action}>
              <Button
                label={r.setting.label}
                variant="secondary"
                onPress={() => {
                  onNavigate?.();
                  router.push(r.setting!.route as never);
                }}
              />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeColors, r: ExpressiveRoles | null) => {
  // Expressive: the notice sits in a tertiary container. Classic: a bordered box.
  const ink = r ? r.con : c.text;
  return StyleSheet.create({
    wrap: { gap: spacing.md, padding: spacing.lg, borderRadius: r ? M3Radius.extraLarge : radius.md, ...(r ? { backgroundColor: r.c } : { borderWidth: 1, borderColor: c.border }) },
    heading: { ...type.heading, fontSize: type.size.xl, color: ink },
    item: { gap: 2 },
    title: { ...type.bodyStrong, fontSize: type.size.base, color: ink },
    body: { ...type.body, fontSize: type.size.md, color: ink, lineHeight: 18 },
    action: { marginTop: spacing.sm, alignSelf: 'flex-start' },
  });
};
