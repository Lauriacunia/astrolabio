import regularFile from '../../../public/fonts/archivo/Archivo-Regular.ttf' with {
  loader: 'binary',
};
import semiBoldFile from '../../../public/fonts/archivo/Archivo-SemiBold.ttf' with {
  loader: 'binary',
};
import stored from '../astrolabe/data/font-widths.json';
import { textWidth } from '../astrolabe/font-metrics';
import { serializeFontWidths } from './font-widths';
import { readFont } from './testing';

describe('the table of font widths', () => {
  it('is up to date', () => {
    expect(
      `${JSON.stringify(stored)}\n` === serializeFontWidths(regularFile, semiBoldFile),
      'data/font-widths.json is out of date: run "npm run generate:font-widths"',
    ).toBe(true);
  });

  it.each([
    [false, regularFile],
    [true, semiBoldFile],
  ])('measures a text as the font does (bold: %s)', (bold, file) => {
    const text = 'Astrolábio (Évora): 100\u00a0% → «AVATAR» × 41,15° N';

    expect(textWidth(text, 3.5, bold)).toBeCloseTo(readFont(file).width(text, 3.5), 6);
  });

  it('refuses a character that it has no width for', () => {
    expect(() => textWidth('A\u2648', 3.5)).toThrow('U+2648');
  });
});
