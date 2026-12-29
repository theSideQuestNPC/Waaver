import type { PixelIconName } from '../PixelIcon';
import type { M3ColorScheme } from '../../constants/themeM3';
import { isNight, roleCycle, type ExpressiveRoles } from '../../constants/expressivePalette';
import type { SoftShapeKind } from '../expressive/SoftShape';

export interface TransferCardPalette {
  background: string;
  foreground: string;
  iconBackground: string;
  iconForeground: string;
  /** The badge shape this role wears in the component sheet. */
  shape?: SoftShapeKind;
}

/** A Waves card: a running one is calm like a details row, a finished one wears the primary colour. */
export type CardKind = 'live' | 'done';

/** Sheet card colours: primary for files and torrents, secondary for video, tertiary for audio, images and archives. */
function rolePalette(icon: PixelIconName, r: ExpressiveRoles, kind?: CardKind): TransferCardPalette {
  const badge = { iconBackground: r.pill, iconForeground: r.pillOn };
  if (kind === 'live') return { background: r.s2, foreground: r.ink, iconBackground: r.c, iconForeground: r.con };
  if (kind === 'done') {
    const { bg, fg } = roleCycle(r, 0);
    return { background: bg, foreground: fg, ...badge };
  }
  // A card is a big area: at night it takes the deep container of its colour.
  const night = isNight(r.ink);
  switch (icon) {
    case 'file-video':
    case 'file-app':
      return { background: night ? r.bC : r.b, foreground: night ? r.bCon : r.bon, shape: 'c9', ...badge };
    case 'file-image':
    case 'file-audio':
    case 'file-archive':
      return { background: night ? r.cC : r.c, foreground: night ? r.cCon : r.con, shape: 'c7', ...badge };
    default:
      return { background: night ? r.aC : r.a, foreground: night ? r.aCon : r.aon, shape: 'burst', ...badge };
  }
}

/** One badge shape per kind of file, so a card says what it holds before its name is read. */
export function badgeShapeFor(glyph: PixelIconName): SoftShapeKind {
  switch (glyph) {
    case 'file-video':
      return 'c9';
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

export function cardIconPalette(icon: PixelIconName, colors: M3ColorScheme, roles?: ExpressiveRoles | null, kind?: CardKind): TransferCardPalette {
  if (roles) return rolePalette(icon, roles, kind);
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
