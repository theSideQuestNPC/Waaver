import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SITE_MARKS, siteMarkFor, type SiteMarkKey } from './siteMarks';

/** A brand-coloured rounded tile with a site's own glyph: YouTube, Instagram, X, Telegram, WhatsApp, TikTok and more. */
export function SiteMark({ site, size = 28 }: { site: SiteMarkKey; size?: number }) {
  const m = SITE_MARKS[site];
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
export function SiteMarkForUrl({ url, size }: { url: string | null | undefined; size?: number }) {
  const key = siteMarkFor(url);
  return key ? <SiteMark site={key} size={size} /> : null;
}

export { siteMarkFor };
