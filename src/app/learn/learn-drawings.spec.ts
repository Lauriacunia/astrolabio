import { PLATE, PLATE_TEXT, QUIET } from './learn-drawings';

/** WCAG 2.2 relative luminance of `#rrggbb`. */
function luminance(colour: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(colour.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const PAPER = '#fafafc';
const onPaper = (colour: string): number => (luminance(PAPER) + 0.05) / (luminance(colour) + 0.05);

describe('colours of the virtual astrolabe', () => {
  it('keeps every line that is read at 3:1 or more on the page', () => {
    for (const colour of [PLATE, PLATE_TEXT, QUIET]) {
      expect(onPaper(colour)).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps what is lit well above the plate', () => {
    // The violet-blue of the lit curve, the Sun's place and the edge of the rule.
    expect(onPaper('#3d2be0') / onPaper(PLATE)).toBeGreaterThanOrEqual(2);
  });
});
