import React from 'react';
import { Button, ListRow, Sheet } from '../ui';
import type { PixelIconName } from '../PixelIcon';

export interface HoldAction {
  key: string;
  label: string;
  icon: PixelIconName;
  onPress: () => void;
  /** Drawn as a filled button above the rows. */
  primary?: boolean;
}

export interface HoldSheetProps {
  visible: boolean;
  onClose: () => void;
  /** The transfer's name. */
  title: string;
  /** What the engine knows about it right now, in one line. */
  facts: string;
  actions: HoldAction[];
}

/**
 * Opened by holding a transfer card. It shows the transfer's name and its figures, and the things to do with it,
 * so a hold never has to start a drag and the list keeps scrolling under a finger.
 */
export function HoldSheet({ visible, onClose, title, facts, actions }: HoldSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title} subtitle={facts} subtitleBreakAnywhere>
      {actions.filter((a) => a.primary).map((a) => (
        <Button
          key={a.key}
          label={a.label}
          icon={a.icon}
          variant="primary"
          fullWidth
          onPress={() => {
            onClose();
            a.onPress();
          }}
        />
      ))}
      {actions.filter((a) => !a.primary).map((a) => (
        <ListRow
          key={a.key}
          icon={a.icon}
          title={a.label}
          onPress={() => {
            onClose();
            a.onPress();
          }}
        />
      ))}
    </Sheet>
  );
}
