// The pages of the PDF in print order, and the two numbers each one has: the one printed on it and
// the one a print dialog knows it by.

export const PAGE_NAMES = [
  'cover',
  'overview',
  'front',
  'back',
  'filmRete',
  'paperRete',
  'parts',
  'assembly1',
  'assembly2',
  'timeTable',
] as const;

export type PageName = (typeof PAGE_NAMES)[number];

/** The cover comes before page 1: it has no number and does not count. */
export const COVER_PAGES = 1;

/** The number printed on a page; 0 for the cover, which shows none. */
export const pageNumber = (name: PageName): number => PAGE_NAMES.indexOf(name) - COVER_PAGES + 1;

/** What to type in a print dialog to print a page: dialogs count the cover. */
export const printerPage = (name: PageName): number => PAGE_NAMES.indexOf(name) + 1;
