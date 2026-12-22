import { createContext, useContext } from 'react';

/** The text colours that read on the page colour itself. A tinted screen provides them; elsewhere there are none. */
export interface PageInk {
  text: string;
  muted: string;
}

export const PageInkContext = createContext<PageInk | null>(null);

/** The colours for text drawn straight on a tinted page, or null on a normal page. */
export function usePageInk(): PageInk | null {
  return useContext(PageInkContext);
}
