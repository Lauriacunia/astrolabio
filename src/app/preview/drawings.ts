// The drawings of the page, from the same primitives and the same SVG renderer as the rest of the
// project. Only the colours differ from the PDF. Loaded in a chunk of its own, after the page.

import { buildBack } from '../astrolabe/back';
import { CAPRICORN_RADIUS, DEGREE, MOTHER_RADIUS, toRadians } from '../astrolabe/constants';
import { paperReteCounts } from '../astrolabe/counts';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES } from '../astrolabe/data/names';
import { SUN_WARNING, VANE_NAMES } from '../astrolabe/data/page-text';
import type { Municipality } from '../astrolabe/data/types';
import { formatLatitude } from '../astrolabe/format';
import { buildFront } from '../astrolabe/front';
import { translate } from '../astrolabe/page';
import { frontLabels } from '../astrolabe/pages';
import { STROKES, flatten, type Colours, type GroupPrimitive } from '../astrolabe/primitives';
import { altitudeCircle, zenith, type Circle, type Point } from '../astrolabe/projection';
import type { Retes } from '../astrolabe/retes';
import { buildAlidade, buildRule, buildVane } from '../astrolabe/rule-alidade';
import { renderSvg } from '../astrolabe/svg';
import {
  DISC,
  DISC_DROP,
  LAVENDER,
  LIGHT_VIOLET,
  VIOLET_BLUE,
  type SharedParts,
} from './instrument';
import type { Callout, Drawing, Fact, Parts, Preview } from './preview.types';

const TOOL = { width: 182, height: 24 };

/** Turns of the rete, the rule and the alidade when assembled. Any would do. */
const RETE_TURN = -40 * DEGREE;
const RULE_TURN = 28 * DEGREE;
const ALIDADE_TURN = 35 * DEGREE;

const number = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 });
const millimetres = (value: number): string => `${number.format(value)}\u00a0mm`;

const painted = (colour: string, only: (style: string) => boolean = () => true): Colours =>
  Object.fromEntries(
    Object.keys(STROKES)
      .filter(only)
      .map((style) => [style, colour]),
  );

function draw(
  elements: GroupPrimitive[],
  size: { width: number; height: number },
  colours: Colours,
  drop = 0,
): Drawing {
  const moved = elements.map((element) => translate(element, { x: 0, y: -drop }));
  const svg = renderSvg(moved, { size, colours });
  return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, ...size };
}

const disc = (element: GroupPrimitive, colour: string): Drawing =>
  draw([element], DISC, painted(colour), DISC_DROP);

export function drawParts(retes: Retes): Parts {
  const back = buildBack({
    labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: SUN_WARNING },
  });
  const paper = paperReteCounts(retes.paper);
  const lines = painted(LAVENDER);
  const rule = buildRule({ name: PART_NAMES.rule.text });
  const alidade = buildAlidade({ name: PART_NAMES.alidade.text });
  const assembly: SharedParts = {
    rete: { ...retes.film, rotation: RETE_TURN },
    rule: { ...rule, rotation: RULE_TURN },
    back,
    alidade: { ...alidade, rotation: ALIDADE_TURN },
    pinholeVane: buildVane('pinhole', VANE_NAMES.pinhole),
    targetVane: buildVane('target', VANE_NAMES.target),
  };

  return {
    assembly,
    rule: draw([rule], TOOL, lines),
    filmRete: disc(retes.film, LAVENDER),
    paperRete: disc(retes.paper, LAVENDER),
    back: disc(back, LAVENDER),
    alidade: draw([alidade], TOOL, lines),
    filmStars: flatten(retes.film).filter((e) => e.style === 'rete-star').length,
    paperStars: paper.stars,
    paperOpenings: paper.openings,
  };
}

/** The point of a circle at `angle`, anticlockwise from the right. */
const on = ({ centre, radius }: Circle, angle: number): Point => ({
  x: centre.x + radius * Math.cos(angle),
  y: centre.y + radius * Math.sin(angle),
});

/** Names for real points of the front, three on each side, from the top down. */
function frontCallouts(latitude: number): Callout[] {
  const centre = { x: 0, y: 0 };
  const callout = (label: string, { x, y }: Point): Callout => ({
    label,
    x: ((x + DISC.width / 2) / DISC.width) * 100,
    y: ((DISC.height / 2 - (y - DISC_DROP)) / DISC.height) * 100,
  });
  return [
    callout('Furo de suspensão', { x: 0, y: 115 }),
    callout('Anel das horas', on({ centre, radius: 91.7 }, 150 * DEGREE)),
    callout('Horizonte', on(altitudeCircle(0, latitude), 243 * DEGREE)),
    callout('Zénite', zenith(latitude)),
    callout('Curva de altura', on(altitudeCircle(20 * DEGREE, latitude), -35 * DEGREE)),
    callout(
      PART_NAMES.tropicOfCapricorn.text,
      on({ centre, radius: CAPRICORN_RADIUS }, -48 * DEGREE),
    ),
  ];
}

export function drawPlace(municipality: Municipality, retes: Retes, parts: Parts): Preview {
  const latitude = toRadians(municipality.latitude);
  const front = buildFront({ latitude, labels: frontLabels(municipality) });
  const written = formatLatitude(municipality.latitude);
  const longitude = `${new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(municipality.longitude))}° ${municipality.longitude < 0 ? 'O' : 'E'}`;

  const { rete, rule } = parts.assembly;
  const assembled = draw(
    [front, rete, rule],
    DISC,
    { ...painted(LIGHT_VIOLET), ...painted(VIOLET_BLUE, (style) => style.startsWith('rete-')) },
    DISC_DROP,
  );

  const facts: Fact[] = [
    { label: 'Latitude', value: written },
    { label: 'Longitude', value: longitude },
    { label: 'Raio da placa', value: millimetres(CAPRICORN_RADIUS) },
    { label: 'Diâmetro do corpo', value: millimetres(2 * MOTHER_RADIUS) },
    { label: 'Raio do horizonte', value: millimetres(altitudeCircle(0, latitude).radius) },
    { label: 'Do centro ao zénite', value: millimetres(zenith(latitude).y) },
    { label: 'Estrelas na aranha A', value: String(parts.filmStars) },
    { label: 'Estrelas na aranha B', value: String(parts.paperStars) },
  ];

  return {
    municipality,
    assembled,
    instrument: { ...parts.assembly, front },
    plate: disc(front, VIOLET_BLUE),
    front: disc(front, LAVENDER),
    callouts: frontCallouts(latitude),
    facts,
    latitude: written,
    plateRadius: millimetres(CAPRICORN_RADIUS),
    parts,
  };
}
