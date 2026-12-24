import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { ExpressiveRoles } from '../../constants/expressivePalette';
import { SoftShape } from '../expressive/SoftShape';
import { PixelIcon, type PixelIconName } from '../PixelIcon';

/** Every fact wears the same nine-lobed badge; its icon says which fact it is. */
export function FactBadge({ icon }: { icon: PixelIconName }) {
  const { roles } = useTheme();
  const r = roles as ExpressiveRoles;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <SoftShape kind="puffy" size={40} fill={r.b}>
        <PixelIcon name={icon} size={20} color={r.bon} />
      </SoftShape>
    </View>
  );
}

/** A row that does something on tap ends in a plain arrow, in the page's own ink. */
export function FactArrow() {
  const { colors } = useTheme();
  return <PixelIcon name="chevron-right" size={24} color={colors.text} />;
}
