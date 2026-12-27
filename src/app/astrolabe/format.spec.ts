import { formatLatitude } from './format';

describe('latitude', () => {
  it('uses a decimal comma', () => {
    expect(formatLatitude(41.14961)).toBe('41,15° N');
  });
});
