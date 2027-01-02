import React from 'react';
import { Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export type WaaverIconName =
  | 'ship'
  | 'anchor'
  | 'waves'
  | 'search'
  | 'feeds'
  | 'settings'
  | 'assistant'
  | 'browser'
  | 'clipboard'
  | 'link'
  | 'queue'
  | 'file'
  | 'plus'
  | 'chevron-right'
  | 'download'
  | 'upload'
  | 'play'
  | 'pause'
  | 'close'
  | 'back'
  | 'more'
  | 'filter'
  | 'globe'
  | 'lock'
  | 'wifi'
  | 'folder'
  | 'copy'
  | 'refresh'
  | 'shield'
  | 'fingerprint'
  | 'share'
  | 'check'
  | 'down'
  | 'up'
  | 'bell'
  | 'sort'
  | 'clock'
  | 'trash'
  | 'video'
  | 'prev'
  | 'next'
  | 'minus'
  | 'heart'
  | 'coffee'
  | 'code'
  | 'stop'
  | 'speed-limit'
  | 'move'
  | 'rule'
  | 'calendar'
  | 'alarm'
  | 'radar'
  | 'announcement'
  | 'bookmark'
  | 'select'
  | 'checkbox-empty'
  | 'external'
  | 'magnet'
  | 'peers'
  | 'tracker'
  | 'pieces'
  | 'grid'
  | 'storage'
  | 'bandwidth'
  | 'ratio'
  | 'interface'
  | 'network'
  | 'power'
  | 'schedule'
  | 'about'
  | 'cloud'
  | 'warning'
  | 'stream'
  | 'sun'
  | 'moon'
  | 'power-off'
  | 'recheck'
  | 'reannounce'
  | 'priority-first'
  | 'boost'
  | 'forward'
  | 'subtitles'
  | 'pencil'
  | 'undo'
  | 'card-text'
  | 'text-size'
  | 'arrow-up'
  | 'arrow-down'
  | 'file-video'
  | 'file-audio'
  | 'file-image'
  | 'file-archive'
  | 'file-doc'
  | 'file-app'
  | 'file-disc'
  | 'qr'
  | 'surprise'
  | 'guide'
  | 'tips'
  | 'bolt'
  | 'rocket'
  | 'compass'
  | 'wand';

interface WaaverIconProps {
  name: WaaverIconName;
  color: string;
  selected?: boolean;
  size?: number;
}

/**
 * Waaver's icons are Google's Material Design Icons (the Material Community set). Each name has a filled glyph
 * (`solid`) and, where Material draws one, an outlined glyph (`line`). Material's own rule applies: outlined at rest,
 * filled once the destination or control is selected. A name with no outlined drawing keeps its one glyph.
 */
type Glyph = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
const icons: Record<WaaverIconName, { solid: Glyph; line?: Glyph }> = {
  'waves': { solid: 'waves' },
  'ship': { solid: 'ferry' },
  'anchor': { solid: 'anchor' },
  'search': { solid: 'magnify' },
  'feeds': { solid: 'rss' },
  'settings': { solid: 'cog', line: 'cog-outline' },
  'assistant': { solid: 'robot-happy', line: 'robot-happy-outline' },
  'browser': { solid: 'web' },
  'clipboard': { solid: 'clipboard-text', line: 'clipboard-text-outline' },
  'link': { solid: 'link-variant' },
  'queue': { solid: 'playlist-plus' },
  'file': { solid: 'file', line: 'file-outline' },
  'plus': { solid: 'plus' },
  'chevron-right': { solid: 'chevron-right' },
  'download': { solid: 'download' },
  'upload': { solid: 'upload' },
  'play': { solid: 'play', line: 'play-outline' },
  'pause': { solid: 'pause' },
  'close': { solid: 'close' },
  'back': { solid: 'arrow-left' },
  'more': { solid: 'dots-horizontal' },
  'filter': { solid: 'tune-variant' },
  'globe': { solid: 'earth' },
  'lock': { solid: 'lock', line: 'lock-outline' },
  'wifi': { solid: 'wifi' },
  'folder': { solid: 'folder', line: 'folder-outline' },
  'copy': { solid: 'content-copy' },
  'refresh': { solid: 'refresh' },
  'shield': { solid: 'shield-check', line: 'shield-check-outline' },
  'fingerprint': { solid: 'fingerprint' },
  'share': { solid: 'share-variant', line: 'share-variant-outline' },
  'check': { solid: 'check' },
  'down': { solid: 'chevron-down' },
  'up': { solid: 'chevron-up' },
  'bell': { solid: 'bell', line: 'bell-outline' },
  'sort': { solid: 'swap-vertical' },
  'clock': { solid: 'clock', line: 'clock-outline' },
  'trash': { solid: 'trash-can', line: 'trash-can-outline' },
  'video': { solid: 'movie-open', line: 'movie-open-outline' },
  'prev': { solid: 'skip-previous', line: 'skip-previous-outline' },
  'next': { solid: 'skip-next', line: 'skip-next-outline' },
  'minus': { solid: 'minus' },
  'heart': { solid: 'heart', line: 'heart-outline' },
  'coffee': { solid: 'coffee', line: 'coffee-outline' },
  'code': { solid: 'code-tags' },
  'stop': { solid: 'stop' },
  'speed-limit': { solid: 'speedometer' },
  'move': { solid: 'cursor-move' },
  'rule': { solid: 'format-list-checks' },
  'calendar': { solid: 'calendar', line: 'calendar-blank-outline' },
  'alarm': { solid: 'alarm' },
  'radar': { solid: 'radar' },
  'announcement': { solid: 'bullhorn' },
  'bookmark': { solid: 'bookmark', line: 'bookmark-outline' },
  'select': { solid: 'checkbox-marked', line: 'checkbox-marked-outline' },
  'checkbox-empty': { solid: 'checkbox-blank-outline' },
  'external': { solid: 'open-in-new' },
  'magnet': { solid: 'magnet' },
  'qr': { solid: 'qrcode-scan' },
  'surprise': { solid: 'dice-multiple', line: 'dice-multiple-outline' },
  'guide': { solid: 'book-open-variant' },
  'tips': { solid: 'lightbulb-on', line: 'lightbulb-on-outline' },
  'bolt': { solid: 'lightning-bolt', line: 'lightning-bolt-outline' },
  'rocket': { solid: 'rocket-launch', line: 'rocket-launch-outline' },
  'compass': { solid: 'compass', line: 'compass-outline' },
  'wand': { solid: 'tune-variant' },
  'peers': { solid: 'account-multiple', line: 'account-multiple-outline' },
  'tracker': { solid: 'radio-tower' },
  'pieces': { solid: 'puzzle', line: 'puzzle-outline' },
  'grid': { solid: 'view-grid', line: 'view-grid-outline' },
  'storage': { solid: 'harddisk' },
  'bandwidth': { solid: 'pulse' },
  'ratio': { solid: 'scale-balance' },
  'interface': { solid: 'palette', line: 'palette-outline' },
  'network': { solid: 'lan' },
  'power': { solid: 'power' },
  'schedule': { solid: 'calendar-clock', line: 'calendar-clock-outline' },
  'about': { solid: 'information', line: 'information-outline' },
  'cloud': { solid: 'cloud', line: 'cloud-outline' },
  'warning': { solid: 'alert', line: 'alert-outline' },
  'stream': { solid: 'broadcast' },
  'sun': { solid: 'white-balance-sunny' },
  'moon': { solid: 'weather-night' },
  'power-off': { solid: 'power-plug-off', line: 'power-plug-off-outline' },
  'recheck': { solid: 'text-search' },
  'reannounce': { solid: 'bullhorn', line: 'bullhorn-outline' },
  'priority-first': { solid: 'arrow-collapse-up' },
  'boost': { solid: 'lightning-bolt', line: 'lightning-bolt-outline' },
  'forward': { solid: 'fast-forward', line: 'fast-forward-outline' },
  'subtitles': { solid: 'subtitles', line: 'subtitles-outline' },
  'pencil': { solid: 'pencil' },
  'undo': { solid: 'undo' },
  'card-text': { solid: 'card-text', line: 'card-text-outline' },
  'text-size': { solid: 'format-size' },
  'arrow-up': { solid: 'arrow-up' },
  'arrow-down': { solid: 'arrow-down' },
  'file-video': { solid: 'file-video', line: 'file-video-outline' },
  'file-audio': { solid: 'file-music', line: 'file-music-outline' },
  'file-image': { solid: 'file-image', line: 'file-image-outline' },
  'file-archive': { solid: 'zip-box', line: 'zip-box-outline' },
  'file-doc': { solid: 'file-document', line: 'file-document-outline' },
  'file-app': { solid: 'application', line: 'application-outline' },
  'file-disc': { solid: 'disc' },
};

// React Native Web has no such props and warns about them on a plain element; there the icon is decorative by aria-hidden alone.
const HIDDEN_FROM_READERS: Record<string, unknown> = Platform.OS === 'web' ? { 'aria-hidden': true } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

export function WaaverIcon({ name, color, selected = false, size = 24 }: WaaverIconProps) {
  const g = icons[name];
  const glyph = selected || !g.line ? g.solid : g.line;
  return <MaterialCommunityIcons name={glyph} size={size} color={color} {...HIDDEN_FROM_READERS} />;
}

/** Google's Material icons for rows whose words would otherwise land on the same picture as their neighbours. */
export const ROW_ICONS: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  Theme: 'style', Mode: 'brightness-6', 'Your three colors': 'colorize', Presets: 'palette', 'Your presets': 'bookmarks',
  'Colour boldness': 'invert-colors', 'Text contrast': 'text-fields', Contrast: 'contrast', 'Pure black': 'dark-mode',
  'Dock style': 'call-to-action', 'Dock names': 'label', 'Dock size': 'zoom-out-map',
  'Recently finished': 'view-carousel', 'Download page look': 'dashboard', 'Transfer name lines': 'short-text', 'File name lines': 'notes',
  'Speed totals': 'functions', 'Show file type icons in Waves': 'perm-media', 'Top tiles': 'view-week', 'Wave speed': 'speed',
  Storage: 'sd-storage', 'Speed test': 'network-check', Today: 'today', Animations: 'animation', 'Turning shapes': '360',
  'Pop-in animations': 'auto-awesome-motion', 'Dock shrinks while scrolling': 'unfold-less', 'Swipe to pause or remove': 'swipe',
  'Swipe right': 'swipe-right', 'Swipe left': 'swipe-left', Vibration: 'vibration', 'Speed units': 'straighten', Tabs: 'tab',
  'Clipboard history': 'history', 'Download presets': 'save-alt',
};

/** One of Google's own Material icons. */
export function GoogleIcon({ name, size, color }: { name: React.ComponentProps<typeof MaterialIcons>['name']; size: number; color: string }) {
  return <MaterialIcons name={name} size={size} color={color} />;
}

/** Any Material community glyph by its own name, for the sea emblems on medals and the profile. */
export type SeaIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
export const SeaIcon = MaterialCommunityIcons;
