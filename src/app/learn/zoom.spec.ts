import { DEGREE } from '../astrolabe/constants';
import { zoomFocus, type ZoomView } from './zoom';

const view: ZoomView = {
  side: 'front',
  plateOnly: false,
  lights: [],
  latitude: 41.15 * DEGREE,
  rule: 0,
  alidade: 0,
  sunHourAngle: 0,
  onDate: false,
  ruleMoved: false,
};
// Millimetres from the pin, y up, of a place in the frame given in fractions from its top left.
const at = ({ x, y }: { x: number; y: number }) => ({ x: x * 192 - 96, y: 126 - y * 222 });

describe('zoomFocus', () => {
  it('looks at the upper tip of the alidade, whichever end that is', () => {
    for (const degrees of [30, 210]) {
      const { x, y } = at(zoomFocus({ ...view, side: 'back', alidade: degrees * DEGREE }));

      expect(x).toBeGreaterThan(60);
      expect(y).toBeGreaterThan(30);
    }
    expect(at(zoomFocus({ ...view, side: 'back', alidade: 150 * DEGREE })).x).toBeLessThan(-60);
  });

  it('looks at the end on the date for the calendar, even below', () => {
    const calendar = { ...view, side: 'back' as const, lights: ['calendar' as const] };

    expect(at(zoomFocus({ ...calendar, alidade: 270 * DEGREE })).y).toBeLessThan(-60);
  });

  it('looks at the end of the rule that reads the hour, on the side of the Sun', () => {
    // The Sun three hours after noon is on the right of the plate.
    const afternoon = { ...view, sunHourAngle: 45 * DEGREE, lights: ['hours' as const] };

    for (const rule of [45, 225]) {
      expect(at(zoomFocus({ ...afternoon, rule: rule * DEGREE })).x).toBeGreaterThan(40);
    }
  });

  it('looks at the Sun on its curve while the rete is turned', () => {
    const sunAt = { x: 30, y: 20 };

    expect(at(zoomFocus({ ...view, curve: 40, sunAt }))).toEqual({
      x: expect.closeTo(30, 6),
      y: expect.closeTo(20, 6),
    });
  });

  it('looks at what the plate alone lights up', () => {
    const plate = { ...view, plateOnly: true };

    expect(at(zoomFocus({ ...plate, lights: ['hours'] })).y).toBeGreaterThan(80);
    expect(at(zoomFocus({ ...plate, lights: ['horizon'] })).x).toBeLessThan(-40);
    expect(at(zoomFocus({ ...plate, lights: ['zenith'] })).x).toBeCloseTo(0, 6);
  });
});
