import type { PixelIconName } from '../PixelIcon';
import type { M3ColorScheme } from '../../constants/themeM3';
import { roleCycle, type ExpressiveRoles } from '../../constants/expressivePalette';
import type { SoftShapeKind } from '../expressive/SoftShape';

export interface TransferCardPalette {
  background: string;
  foreground: string;
  iconBackground: string;
  iconForeground: string;
  /** The badge shape this role wears in the component sheet. */
  shape?: SoftShapeKind;
}

/** Sheet card colours: primary for files and torrents, secondary for video, tertiary for audio, images and archives. */
function rolePalette(icon: PixelIconName, r: ExpressiveRoles, tone?: number): TransferCardPalette {
  const badge = { iconBackground: r.pill, iconForeground: r.pillOn };
  // Every card uses the three main colours in turn: primary, secondary, tertiary, then primary again. The third card
  // is tertiary and the fourth is primary.
  if (tone !== undefined) {
    const t = ((tone % 3) + 3) % 3;
    const { bg, fg } = roleCycle(r, tone);
    const shape: SoftShapeKind = t === 0 ? 'burst' : t === 1 ? 'c9' : 'c7';
    return { background: bg, foreground: fg, shape, ...badge };
  }
  switch (icon) {
    case 'file-video':
    case 'file-app':
      return { background: r.b, foreground: r.bon, shape: 'c9', ...badge };
    case 'file-image':
    case 'file-audio':
    case 'file-archive':
      return { background: r.c, foreground: r.con, shape: 'c7', ...badge };
    default:
      return { background: r.a, foreground: r.aon, shape: 'burst', ...badge };
  }
}

/** One badge shape per kind of file, so a card says what it holds before its name is read. A torrent always wears the clover. */
export function badgeShapeFor(glyph: PixelIconName, torrent = false): SoftShapeKind {
  if (torrent) return 'clover';
  switch (glyph) {
    case 'file-video':
      return 'tri';
    case 'file-audio':
      return 'flower';
    case 'file-image':
      return 'sunny';
    case 'file-archive':
      return 'puffy';
    case 'file-app':
      return 'c8';
    default:
      return 'c9';
  }
}

export function cardIconPalette(icon: PixelIconName, colors: M3ColorScheme, roles?: ExpressiveRoles | null, tone?: number): TransferCardPalette {
  if (roles) return rolePalette(icon, roles, tone);
  switch (icon) {
    case 'file-disc':
      return {
        background: colors.primaryContainer,
        foreground: colors.onPrimaryContainer,
        iconBackground: colors.primary,
        iconForeground: colors.onPrimary,
      };
    case 'file-video':
    case 'file-app':
      return {
        background: colors.secondaryContainer,
        foreground: colors.onSecondaryContainer,
        iconBackground: colors.secondary,
        iconForeground: colors.onSecondary,
      };
    case 'file-image':
    case 'file-audio':
    case 'file-archive':
      return {
        background: colors.tertiaryContainer,
        foreground: colors.onTertiaryContainer,
        iconBackground: colors.tertiary,
        iconForeground: colors.onTertiary,
      };
    default:
      return {
        background: colors.primaryContainer,
        foreground: colors.onPrimaryContainer,
        iconBackground: colors.primary,
        iconForeground: colors.onPrimary,
      };
  }
}
