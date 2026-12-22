import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, type } from '../../constants/theme';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { SoftShape } from '../expressive/SoftShape';
import { WaaverIcon, type WaaverIconName } from '../WaaverIcon';

/** The primary card at the top of an add screen: a soft badge, what is being added, and its size in mono. Expressive only. */
export function TransferInfoCard({ icon = 'download', title, details }: { icon?: WaaverIconName; title: string; details: string }) {
  const { roles, colors } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(colors, r), [colors, r]);
  if (!r) return null;
  return (
    <View style={styles.card} accessible accessibilityLabel={`${title}. ${details}`}>
      <SoftShape kind="burst" size={56} fill={r.pill}>
        <WaaverIcon name={icon} size={26} color={r.pillOn} />
      </SoftShape>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={2} ellipsizeMode="middle">{title}</Text>
        <Text style={styles.details} numberOfLines={1}>{details}</Text>
      </View>
    </View>
  );
}

/** "Save to" as a card: a secondary icon square, the folder in the card's own words, and a slot for the change button. */
export function SaveToCard({ label, destination, note, children }: { label: string; destination: string; note?: string | null; children?: React.ReactNode }) {
  const { roles, colors } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const styles = useMemo(() => makeStyles(colors, r), [colors, r]);
  if (!r) return null;
  return (
    <View style={styles.save}>
      <View style={styles.saveIcon}>
        <WaaverIcon name="folder" size={24} color={r.bon} />
      </View>
      <View style={styles.text}>
        <Text style={styles.saveLabel}>{label}</Text>
        <Text style={styles.saveValue} numberOfLines={1} ellipsizeMode="middle" accessibilityLabel={`${label} ${destination}`}>{destination}</Text>
        {note ? <Text style={styles.saveNote} numberOfLines={1}>{note}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const makeStyles = (c: ThemeColors, r: ExpressiveRoles | null) =>
  StyleSheet.create({
    card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: r?.a, borderRadius: 36, borderBottomLeftRadius: 12 }, // design-exception: sheet information card 36 / 12
    text: { flex: 1, minWidth: 0 },
    title: { ...type.heading, fontSize: 17, lineHeight: 22, color: r?.aon }, // design-exception: card title 17
    details: { ...type.mono, fontSize: 12, marginTop: 3, color: r?.aon, opacity: 0.8 }, // design-exception: card detail 12
    save: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingLeft: 16, borderRadius: 28, backgroundColor: c.surface }, // design-exception: sheet info card 28
    saveIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: r?.b, alignItems: 'center', justifyContent: 'center' }, // design-exception: sheet icon square 48 / 16
    saveLabel: { ...type.body, fontSize: 13, color: c.textMuted }, // design-exception: card caption 13
    saveValue: { ...type.bodyStrong, fontSize: 17, color: c.text, marginTop: 1 }, // design-exception: card value 17
    saveNote: { ...type.body, fontSize: 13, color: c.textMuted, marginTop: 1 }, // design-exception: card caption 13
  });
