import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Sheet } from '../ui';
import { SoftShape, type SoftShapeKind } from '../expressive/SoftShape';
import { WaaverIcon } from '../WaaverIcon';
import { useTheme } from '../../context/ThemeContext';
import { surpriseCopy as C } from '../../constants/copy';
import { spacing, type } from '../../constants/theme';
import { pickSurprise, type Surprise } from '../../utils/surprise';
import type { ExpressiveRoles } from '../../constants/expressivePalette';

const SHAPES: SoftShapeKind[] = ['burst', 'c9', 'c8', 'c7'];

/** Surprise me: one real thing Waaver can do. Try it opens that screen; Another one shows a different thing. It never starts a download. */
export function SurpriseSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const { colors, roles } = useTheme();
  const r = roles as ExpressiveRoles | null;
  const [item, setItem] = useState<Surprise | null>(null);
  const [turn, setTurn] = useState(0);
  const styles = useMemo(() => makeStyles(colors.text, colors.textMuted), [colors]);

  // A new card each time the sheet opens.
  useEffect(() => {
    if (visible) setItem((prev) => pickSurprise(prev?.id));
  }, [visible]);

  if (!item) return null;
  return (
    <Sheet visible={visible} onClose={onClose} title={C.title}>
      <View style={styles.body}>
        <SoftShape kind={SHAPES[turn % SHAPES.length]} size={96} fill={r?.c ?? colors.accent} spin>
          <WaaverIcon name={item.icon} size={42} color={r?.con ?? colors.onAccent} />
        </SoftShape>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.text}>{item.body}</Text>
        <View style={styles.actions}>
          <Button
            label={C.try}
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => {
              onClose();
              router.push(item.route as never);
            }}
          />
          <Button
            label={C.another}
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => {
              setItem(pickSurprise(item.id));
              setTurn((t) => t + 1);
            }}
          />
        </View>
      </View>
    </Sheet>
  );
}

const makeStyles = (text: string, muted: string) =>
  StyleSheet.create({
    body: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.md },
    title: { ...type.heading, fontSize: type.size.xl, color: text, textAlign: 'center' },
    text: { ...type.body, fontSize: type.size.md, lineHeight: 22, color: muted, textAlign: 'center' }, // design-exception: readable body line height
    actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
  });
