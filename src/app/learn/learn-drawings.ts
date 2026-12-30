// The flat drawings of the virtual astrolabe: those of the PDF, one image for each part, all in
// the same frame with the pin at the same place, so that the browser can turn them.

import { Service } from '@angular/core';

import { buildBack } from '../astrolabe/back';
import { toRadians } from '../astrolabe/constants';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES } from '../astrolabe/data/names';
import { SUN_WARNING } from '../astrolabe/data/page-text';
import type { Municipality } from '../astrolabe/data/types';
import { buildFront } from '../astrolabe/front';
import { withoutMarks } from '../astrolabe/isometric';
import { loadRetes } from '../astrolabe/load-retes';
import { translate } from '../astrolabe/page';
import { frontLabels } from '../astrolabe/pages';
import { STROKES, type Colours, type GroupPrimitive } from '../astrolabe/primitives';
import { buildAlidade, buildRule } from '../astrolabe/rule-alidade';
import { flat, loopsOf } from '../astrolabe/solid';
import { renderSvg } from '../astrolabe/svg';
import { orthographicView } from '../astrolabe/view';
import { DISC, DISC_DROP, VIOLET_BLUE } from '../preview/instrument';

/** Each one an SVG as a `data:` address. */
export interface Layers {
  plate: string;
  rete: string;
  rule: string;
  back: string;
  alidade: string;
}

/** The plate stays paler than what is lit, and yet 3:1 on the paper, so that it can be read. */
export const PLATE = '#887ee8';
export const PLATE_TEXT = '#5546d8';
export const QUIET = '#8d83ec';
const BLADE = '#ecebfd';
const INK = '#12111a';

const painted = (colour: string): Colours =>
  Object.fromEntries(Object.keys(STROKES).map((style) => [style, colour]));

function image(elements: GroupPrimitive[], colours: Colours): string {
  const moved = elements.map((element) => translate(element, { x: 0, y: -DISC_DROP }));
  const svg = renderSvg(moved, { size: DISC, colours, minStroke: 0.22 });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Without its names, which are too small to read over the plate. */
const withoutText = (drawing: GroupPrimitive): GroupPrimitive => ({
  ...drawing,
  children: drawing.children
    .filter((child) => child.kind !== 'text' && child.kind !== 'arc-text')
    .map((child) => (child.kind === 'group' ? withoutText(child) : child)),
});

/** The rule or the alidade as an opaque piece with ink lines. */
function blade(tool: GroupPrimitive): string {
  const fill = flat(loopsOf(tool), 0, orthographicView(0, 0), 'model-blade');
  return image([{ ...tool, children: [fill, ...tool.children] }], {
    ...painted(INK),
    'model-blade': BLADE,
  });
}

/** Draws the parts, once for those that are the same for every municipality. */
@Service()
export class LearnDrawings {
  private shared?: Promise<Omit<Layers, 'plate'>>;

  async draw(municipality: Municipality): Promise<Layers> {
    this.shared ??= this.drawShared().catch((error: unknown) => {
      // So that the next try loads again.
      this.shared = undefined;
      throw error;
    });
    const shared = await this.shared;
    const latitude = toRadians(municipality.latitude);
    const front = buildFront({ latitude, labels: frontLabels(municipality) });
    return {
      ...shared,
      plate: image([front], { ...painted(PLATE), label: PLATE_TEXT }),
    };
  }

  private async drawShared(): Promise<Omit<Layers, 'plate'>> {
    const { film } = await loadRetes();
    const ecliptic = Object.fromEntries(
      Object.keys(STROKES)
        .filter((style) => style.startsWith('rete-ecliptic') || style === 'rete-zodiac')
        .map((style) => [style, VIOLET_BLUE]),
    );
    const back = buildBack({
      labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: SUN_WARNING },
    });
    return {
      rete: image([withoutText(withoutMarks(film))], { ...painted(QUIET), ...ecliptic }),
      back: image([back], { ...painted(QUIET), label: PLATE_TEXT }),
      rule: blade(buildRule({ name: PART_NAMES.rule.text })),
      alidade: blade(buildAlidade({ name: PART_NAMES.alidade.text })),
    };
  }
}
