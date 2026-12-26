// Helpers for the specs of this folder. Spherical astronomy written out directly, so that the
// drawing is compared with something that does not use the projection functions.

import { pointOnCircle } from './clip';
import { boxCrossesSegment, CHARACTER_WIDTH, type Box } from './label-placement';
import type { ArcTextPrimitive, Primitive, TextPrimitive } from './primitives';
import type { Point } from './projection';

/** Equatorial coordinates of a point of the sky, from altitude and azimuth (south through west). */
export function horizontalToHourAngle(altitude: number, azimuth: number, latitude: number) {
  return {
    declination: Math.asin(
      Math.sin(latitude) * Math.sin(altitude) -
        Math.cos(latitude) * Math.cos(altitude) * Math.cos(azimuth),
    ),
    hourAngle: Math.atan2(
      Math.sin(azimuth) * Math.cos(altitude),
      Math.cos(azimuth) * Math.cos(altitude) * Math.sin(latitude) +
        Math.sin(altitude) * Math.cos(latitude),
    ),
  };
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

export function rotate({ x, y }: Point, angle: number): Point {
  return {
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
  };
}

/** J2000.0 positions of bright stars, typed here independently of data/stars.json. */
export const BRIGHT_STARS_J2000 = [
  { name: 'Sirius', hours: 6 + 45 / 60 + 8.92 / 3600, degrees: -(16 + 42 / 60 + 58 / 3600) },
  { name: 'Capella', hours: 5 + 16 / 60 + 41.36 / 3600, degrees: 45 + 59 / 60 + 52.8 / 3600 },
  { name: 'Rigel', hours: 5 + 14 / 60 + 32.27 / 3600, degrees: -(8 + 12 / 60 + 5.9 / 3600) },
  { name: 'Procyon', hours: 7 + 39 / 60 + 18.12 / 3600, degrees: 5 + 13 / 60 + 30 / 3600 },
  { name: 'Betelgeuse', hours: 5 + 55 / 60 + 10.31 / 3600, degrees: 7 + 24 / 60 + 25.4 / 3600 },
  { name: 'Vega', hours: 18 + 36 / 60 + 56.34 / 3600, degrees: 38 + 47 / 60 + 1.3 / 3600 },
];

/**
 * The Sun warning as the specs and the review script write it. The English sentence is the one of
 * docs/parts-spec.md; the other two are unreviewed drafts, not the translations of the app.
 */
export const SAMPLE_SUN_WARNINGS = {
  'pt-PT': 'Nunca olhe para o Sol através das miras. Use a sombra ou o ponto de luz.',
  es: 'Nunca mires al Sol a través de las miras. Usa la sombra o el punto de luz.',
  en: 'Never look at the Sun through the sights. Use the shadow or the spot of light.',
};

/**
 * The boxes a text takes, from the estimated character width: one for a straight text, one per
 * character along a circle. A middle anchor is assumed.
 */
export function textBoxes(text: TextPrimitive | ArcTextPrimitive): Box[] {
  const width = text.size * CHARACTER_WIDTH;
  const halfHeight = text.size * 0.5;
  if (text.kind === 'text') {
    const halfWidth = (text.text.length * width) / 2;
    return [{ centre: text.position, halfWidth, halfHeight, rotation: text.rotation }];
  }
  const reading = text.orientation === 'outward' ? -1 : 1;
  return Array.from({ length: text.text.length }, (_, i) => {
    const offset = (i + 0.5 - text.text.length / 2) * width;
    const angle = text.angle + (reading * offset) / text.radius;
    return {
      centre: {
        x: text.centre.x + text.radius * Math.cos(angle),
        y: text.centre.y + text.radius * Math.sin(angle),
      },
      halfWidth: width / 2,
      halfHeight,
      rotation: angle + (reading * Math.PI) / 2,
    };
  });
}

/**
 * Page titles, notes and vane names for the specs and the review script. They are drafts in the
 * three languages, not reviewed, and not the translations of the app.
 */
export const SAMPLE_PAGE_TEXT = {
  'pt-PT': {
    vanes: { pinhole: 'Orifício', target: 'Alvo' },
    front: {
      title: 'Astrolábio do Porto: frente',
      notes: 'Imprima a 100 % e confirme a régua de 100 mm. Recorte pelo contorno exterior.',
    },
    back: {
      title: 'Astrolábio do Porto: verso',
      notes: 'Imprima a 100 %. Cole costas com costas com a frente, com um cartão rígido no meio.',
    },
    rete: {
      title: 'Astrolábio do Porto: aranha em película',
      notes: 'Imprima a 100 % em película transparente. Recorte o círculo exterior.',
    },
    paperRete: {
      title: 'Astrolábio do Porto: aranha de cartão',
      notes:
        'Imprima a 100 % em cartão. Recorte as áreas marcadas com ×: primeiro as aberturas e por último o círculo exterior.',
    },
    parts: {
      title: 'Astrolábio do Porto: régua, alidade e miras',
      notes: `Recorte pelas linhas cheias e dobre pelas tracejadas. Fure os dois orifícios. ${SAMPLE_SUN_WARNINGS['pt-PT']}`,
    },
  },
  es: {
    vanes: { pinhole: 'Orificio', target: 'Diana' },
    front: {
      title: 'Astrolabio de Porto: anverso',
      notes: 'Imprime al 100 % y comprueba la regla de 100 mm. Recorta por el contorno exterior.',
    },
    back: {
      title: 'Astrolabio de Porto: reverso',
      notes:
        'Imprime al 100 %. Pega espalda con espalda con el anverso, con un cartón rígido en medio.',
    },
    rete: {
      title: 'Astrolabio de Porto: araña en película',
      notes: 'Imprime al 100 % en película transparente. Recorta el círculo exterior.',
    },
    paperRete: {
      title: 'Astrolabio de Porto: araña de cartulina',
      notes:
        'Imprime al 100 % en cartulina. Recorta las áreas marcadas con ×: primero las aberturas y al final el círculo exterior.',
    },
    parts: {
      title: 'Astrolabio de Porto: regla, alidada y pínulas',
      notes: `Recorta por las líneas continuas y dobla por las discontinuas. Perfora los dos orificios. ${SAMPLE_SUN_WARNINGS.es}`,
    },
  },
  en: {
    vanes: { pinhole: 'Pinhole', target: 'Target' },
    front: {
      title: 'Porto astrolabe: front',
      notes: 'Print at 100 % and check the 100 mm ruler. Cut along the outer outline.',
    },
    back: {
      title: 'Porto astrolabe: back',
      notes: 'Print at 100 %. Glue back to back with the front, with stiff card between them.',
    },
    rete: {
      title: 'Porto astrolabe: film rete',
      notes: 'Print at 100 % on transparent film. Cut out the outer circle.',
    },
    paperRete: {
      title: 'Porto astrolabe: paper rete',
      notes:
        'Print at 100 % on card. Cut out the areas marked ×: the openings first and the outer circle last.',
    },
    parts: {
      title: 'Porto astrolabe: rule, alidade and vanes',
      notes: `Cut along the solid lines and fold along the dashed ones. Pierce the two pinholes. ${SAMPLE_SUN_WARNINGS.en}`,
    },
  },
};

/**
 * The room the glyphs take, deliberately smaller than the estimate of `textBoxes`: digits and
 * capitals are about 0.7 em high.
 */
export const ink = (text: TextPrimitive | ArcTextPrimitive): Box[] =>
  textBoxes(text).map((box) => ({
    ...box,
    halfWidth: (box.halfWidth * 0.55) / CHARACTER_WIDTH,
    halfHeight: box.halfHeight * 0.7,
  }));

/** Whether a line, arc or circle runs through a box. Only the part of a curve near it is split. */
export function crosses(box: Box, element: Primitive): boolean {
  if (element.kind === 'line') return boxCrossesSegment(box, [element.from, element.to]);
  if (element.kind !== 'arc' && element.kind !== 'circle') return false;
  const { centre, radius } = element;
  const reach = Math.hypot(box.halfWidth, box.halfHeight);
  const away = Math.hypot(box.centre.x - centre.x, box.centre.y - centre.y);
  if (Math.abs(away - radius) > reach) return false;
  const [start, sweep] = element.kind === 'arc' ? [element.start, element.sweep] : [0, 2 * Math.PI];
  const count = Math.ceil((sweep * radius) / 0.5);
  const at = (i: number): Point => pointOnCircle(element, start + (sweep * i) / count);
  const near = (p: Point) => Math.hypot(p.x - box.centre.x, p.y - box.centre.y) <= reach + 0.5;
  for (let i = 0; i < count; i++) {
    const a = at(i);
    if (near(a) && boxCrossesSegment(box, [a, at(i + 1)])) return true;
  }
  return false;
}
