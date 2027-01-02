import React from 'react';
import { GestureDetector, MouseButton, PointerType, useTapGesture } from 'react-native-gesture-handler';

/** Calls `onRightClick` for a mouse's right button on the child. Touch is never taken over. */
export function RightClick({ onRightClick, children }: { onRightClick: (x: number, y: number) => void; children: React.ReactElement }) {
  const gesture = useTapGesture({
    mouseButton: MouseButton.RIGHT,
    // On Android the button filter only applies to a mouse, so a finger reaches this too. Asking for two pointers means
    // the tap never activates, and so never cancels the child's own press.
    minPointers: 2,
    runOnJS: true,
    onBegin: (e) => {
      if (e.pointerType === PointerType.MOUSE) onRightClick(e.absoluteX, e.absoluteY);
    },
  });
  return <GestureDetector gesture={gesture}>{children}</GestureDetector>;
}
