import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SITE_MARKS, siteMarkFor, type SiteMarkKey } from './siteMarks';

/** A site's own glyph: YouTube, Instagram, X, Telegram, WhatsApp, TikTok and more. Pass `color` to draw the glyph alone in the same colour as the other icons; without it the mark sits on its brand-coloured tile. */
export function SiteMark({ site, size = 28, color }: { site: SiteMarkKey; size?: number; color?: string }) {
  const m = SITE_MARKS[site];
  if (color) {
    return (
      <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={m.d} fill={color} />
        </Svg>
      </View>
    );
  }
  const glyph = Math.round(size * 0.62);
  return (
    <View
      style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: m.tile, alignItems: 'center', justifyContent: 'center' }} // design-exception: brand tile corner is a share of its size
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={glyph} height={glyph} viewBox="0 0 24 24">
        <Path d={m.d} fill={m.glyph} />
      </Svg>
    </View>
  );
}

/** The mark for a link, or null when the link is not from one of the known sites. */
export function SiteMarkForUrl({ url, size, color }: { url: string | null | undefined; size?: number; color?: string }) {
  const key = siteMarkFor(url);
  return key ? <SiteMark site={key} size={size} color={color} /> : null;
}

export { siteMarkFor };
