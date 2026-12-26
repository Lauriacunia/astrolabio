import { formatLatitude } from './format';

describe('latitude', () => {
  it.each([
    ['pt-PT', '41,15° N'],
    ['es', '41,15° N'],
    ['en', '41.15° N'],
  ])('uses the decimal mark of %s', (locale, expected) => {
    expect(formatLatitude(41.14961, locale)).toBe(expected);
  });
});
