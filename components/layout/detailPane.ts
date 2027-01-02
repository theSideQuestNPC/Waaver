import { createContext } from 'react';

/** Set when a transfer's page is drawn in the tablet's right panel instead of as its own screen. `heroHeight` is the list's ticket, so the two top cards end level. */
export const DetailPaneContext = createContext<{ id: string; close: () => void; heroHeight?: number } | null>(null);
