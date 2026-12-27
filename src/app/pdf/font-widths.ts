// Writes the table of advance widths that the layout code wraps text with
// (astrolabe/data/font-widths.json). It runs at build time, in scripts/generate-font-widths.mjs,
// and in the spec that fails when the table is out of date. The app never loads this module.

import { readFont } from './testing';

/** Characters kept in the table: Latin with its accents, punctuation and a few signs. */
const RANGES: readonly (readonly [number, number])[] = [
  [0x20, 0x7e],
  [0xa0, 0x17f],
  [0x2010, 0x2044],
  [0x2190, 0x2193],
  [0x2212, 0x2212],
];

/** Widths in thousandths of the em, for the characters that both weights have. */
export function serializeFontWidths(
  regularFile: Uint8Array<ArrayBuffer>,
  semiBoldFile: Uint8Array<ArrayBuffer>,
): string {
  const faces = [readFont(regularFile), readFont(semiBoldFile)];
  const characters = RANGES.flatMap(([from, to]) =>
    Array.from({ length: to - from + 1 }, (_, i) => String.fromCharCode(from + i)),
  ).filter((c) => faces.every((face) => face.glyphOf(c)));
  const [regular, semiBold] = faces.map((face) =>
    characters.map((c) => Math.round(face.advanceOfGlyph(face.glyphOf(c)) * 1000)),
  );
  return `${JSON.stringify({ characters: characters.join(''), regular, semiBold })}\n`;
}
