// Where the magnified drawing looks: at the tip or the scale that is being read.

import { OBLIQUITY } from '../astrolabe/constants';
import { declinationRadius, zenith } from '../astrolabe/projection';
import { DISC, DISC_DROP } from '../preview/instrument';
import type { Light, Side } from './lessons';

export interface ZoomView {
  side: Side;
  plateOnly: boolean;
  lights: readonly Light[];
  /** Radians, as the turns. */
  latitude: number;
  rule: number;
  alidade: number;
  sunHourAngle: number;
  curve?: number;
  /** The alidade lies on the date, whatever is lit. */
  onDate: boolean;
  /** The rule was moved after the rete and the date. */
  ruleMoved: boolean;
  /** Where the Sun's place is, in millimetres from the pin, y up. */
  sunAt?: { x: number; y: number };
}

/** Distances from the pin, in millimetres, of what is read at the end of a part. */
const RULE_END = 86;
const ALIDADE_END = 82;
const CALENDAR_SCALES = 74;
const HOUR_RING = 88;

const towards = (angle: number, radius: number) => ({
  x: radius * Math.cos(angle),
  y: radius * Math.sin(angle),
});

function pointRead(view: ZoomView): { x: number; y: number } {
  const lit = (light: Light) => view.lights.includes(light);
  if (view.side === 'back') {
    // The date and the zodiac are read at one end of the alidade, wherever it points.
    if (lit('calendar') || view.onDate) return towards(view.alidade, CALENDAR_SCALES);
    // The altitude is read at whichever end is up.
    const upper = Math.sin(view.alidade) < -1e-9 ? view.alidade + Math.PI : view.alidade;
    return towards(upper, ALIDADE_END);
  }
  if (view.plateOnly) {
    if (lit('hours')) return { x: 0, y: HOUR_RING };
    if (lit('zenith')) return zenith(view.latitude);
    // East, on the left, where the horizon crosses the equator.
    if (lit('horizon')) return { x: -declinationRadius(0), y: 0 };
    if (lit('noon')) {
      return { x: 0, y: (declinationRadius(OBLIQUITY) + declinationRadius(-OBLIQUITY)) / 2 };
    }
    return { x: 0, y: 0 };
  }
  // While the rete is turned, the eye is on the Sun's place and its curve.
  if (view.sunAt && view.curve !== undefined && !lit('hours') && !view.ruleMoved) {
    return view.sunAt;
  }
  // Otherwise on the end of the rule that lies on the side of the Sun.
  const sun = Math.PI / 2 - view.sunHourAngle;
  const end = Math.cos(view.rule - sun) < 0 ? view.rule + Math.PI : view.rule;
  return towards(end, RULE_END);
}

/** The point read, in fractions of the frame of the drawing from its top left corner. */
export function zoomFocus(view: ZoomView): { x: number; y: number } {
  const { x, y } = pointRead(view);
  return {
    x: (DISC.width / 2 + x) / DISC.width,
    y: (DISC.height / 2 + DISC_DROP - y) / DISC.height,
  };
}
