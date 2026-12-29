import React, { memo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { ICON_PATHS, ICON_VIEWBOX } from './icons.generated';
import { WaaverIcon, type WaaverIconName } from './WaaverIcon';

/** `radar` and `announcement` have no pixel glyph: Classic draws the alarm and the bell, Expressive their rounded icons. */
export type PixelIconName = keyof typeof ICON_PATHS | 'radar' | 'announcement' | 'anchor';

/** Allowed icon sizes (px). 24 is crisp 1:1 and the default; 48 is 2x. 16/20 only for inline stats. */
export type PixelIconSize = 16 | 20 | 24 | 28 | 32 | 36 | 48;

export interface PixelIconProps {
  name: PixelIconName;
  size?: PixelIconSize;
  color?: string;
  accessibilityLabel?: string;
}

const crisp = { shapeRendering: 'crispEdges' } as object;

/** Pixel names that have a rounded line version in the Waaver set. Expressive draws those instead. */
const ROUNDED: Partial<Record<string, WaaverIconName>> = {
  'transfers': 'waves',
  'search': 'search',
  'feeds': 'feeds',
  'settings': 'settings',
  'tab-transfers': 'waves',
  'tab-search': 'search',
  'tab-feeds': 'feeds',
  'tab-settings': 'settings',
  'heart': 'heart',
  'coffee': 'coffee',
  'upi': 'code',
  'code': 'code',
  'github': 'code',
  'plus': 'plus',
  'minus': 'minus',
  'arrow-up': 'arrow-up',
  'arrow-down': 'arrow-down',
  'text-size': 'text-size',
  'close': 'close',
  'back': 'back',
  'chevron-right': 'chevron-right',
  'chevron-down': 'down',
  'more': 'more',
  'check': 'check',
  'pause': 'pause',
  'play': 'play',
  'stop': 'stop',
  'retry': 'refresh',
  'trash': 'trash',
  'folder': 'folder',
  'file': 'file',
  'share': 'share',
  'speed-limit': 'speed-limit',
  'move': 'move',
  'rule': 'rule',
  'calendar': 'calendar',
  'alarm': 'alarm',
  'radar': 'radar',
  'announcement': 'announcement',
  'link': 'link',
  'bookmark': 'bookmark',
  'clipboard': 'clipboard',
  'sort': 'sort',
  'filter': 'filter',
  'select': 'select',
  'checkbox-empty': 'checkbox-empty',
  'copy': 'copy',
  'external': 'external',
  'magnet': 'magnet',
  'download': 'download',
  'upload': 'upload',
  'clock': 'clock',
  'peers': 'peers',
  'tracker': 'tracker',
  'pieces': 'pieces',
  'grid': 'grid',
  'storage': 'storage',
  'bandwidth': 'bandwidth',
  'queue': 'queue',
  'ratio': 'ratio',
  'interface': 'interface',
  'network': 'network',
  'browser': 'globe',
  'wifi': 'wifi',
  'power': 'power',
  'schedule': 'schedule',
  'about': 'about',
  'anchor': 'anchor',
  'cloud': 'cloud',
  'assistant': 'assistant',
  'tab-assistant': 'assistant',
  'bell': 'bell',
  'shield': 'shield',
  'warning': 'warning',
  'stream': 'stream',
  'sun': 'sun',
  'moon': 'moon',
  'power-off': 'power-off',
  'recheck': 'recheck',
  'reannounce': 'reannounce',
  'priority-first': 'priority-first',
  'file-video': 'file-video',
  'file-audio': 'file-audio',
  'file-image': 'file-image',
  'file-archive': 'file-archive',
  'file-doc': 'file-doc',
  'file-app': 'file-app',
  'file-disc': 'file-disc',
  'boost': 'boost',
  'lock': 'lock',
  'forward': 'forward',
  'subtitles': 'subtitles',
  'pencil': 'pencil',
  'undo': 'undo',
  'card-text': 'card-text',
  'grid-3x2': 'grid',
};

/**
 * Unrestricted-size renderer behind <PixelIcon/>.
 */
const PixelGlyph = memo(function PixelGlyph({
  name,
  size,
  color,
  accessibilityLabel,
}: {
  name: PixelIconName;
  size: number;
  color?: string;
  accessibilityLabel?: string;
}) {
  const { colors, expressive } = useTheme();
  const fill = color ?? colors.accentText;
  const rounded = expressive ? ROUNDED[name] : undefined;
  if (rounded) return <WaaverIcon name={rounded} color={fill} size={size} />;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${ICON_VIEWBOX} ${ICON_VIEWBOX}`}
      {...(accessibilityLabel ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel } : null)}
      {...crisp}
    >
      <Path d={ICON_PATHS[name === 'radar' ? 'alarm' : name === 'announcement' ? 'bell' : name === 'anchor' ? 'download' : name]} fill={fill} {...crisp} />
    </Svg>
  );
});

/** The one icon family for Maglev: pixelarticons, 24x24 grid, filled paths. */
export function PixelIcon({ name, size = 24, color, accessibilityLabel }: PixelIconProps) {
  return <PixelGlyph name={name} size={size} color={color} accessibilityLabel={accessibilityLabel} />;
}

export default PixelIcon;
