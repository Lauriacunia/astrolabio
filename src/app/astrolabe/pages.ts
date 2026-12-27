// The pages of the PDF for one municipality, in print order. Pages that come later, such as the
// cover and the instructions, go in the list that `buildPages` returns.

import { buildBack } from './back';
import { toRadians } from './constants';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES } from './data/names';
import { SUN_WARNING, VANE_NAMES, pageTexts } from './data/page-text';
import type { Municipality } from './data/types';
import { formatLatitude } from './format';
import { buildFront, type FrontLabels } from './front';
import { buildDiscPage, buildPartsPage, type Page } from './page';
import type { Retes } from './retes';

/** The only parts of a municipality that the pages depend on. */
export type Place = Pick<Municipality, 'name' | 'latitude'>;

/** The texts written on the plate of the front. */
export function frontLabels({ name, latitude }: Place): FrontLabels {
  return {
    place: name,
    latitude: formatLatitude(latitude),
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'O',
    twilight: PART_NAMES.twilight.text,
    equator: PART_NAMES.equator.text,
    tropicOfCancer: PART_NAMES.tropicOfCancer.text,
    tropicOfCapricorn: PART_NAMES.tropicOfCapricorn.text,
  };
}

export function buildPages(
  place: Place,
  retes: Retes,
  /** How the page titles name the municipality: see `titlePlace`. */
  titleName = place.name,
): Page[] {
  const front = buildFront({ latitude: toRadians(place.latitude), labels: frontLabels(place) });
  const back = buildBack({
    labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: SUN_WARNING },
  });
  const text = pageTexts(titleName);

  return [
    buildDiscPage({ drawing: front, text: text.front }),
    buildDiscPage({ drawing: back, text: text.back }),
    buildDiscPage({ drawing: retes.film, text: text.rete }),
    buildDiscPage({ drawing: retes.paper, text: text.paperRete }),
    buildPartsPage({
      labels: {
        rule: PART_NAMES.rule.text,
        alidade: PART_NAMES.alidade.text,
        pinholeVane: VANE_NAMES.pinhole,
        targetVane: VANE_NAMES.target,
      },
      text: text.parts,
    }),
  ];
}
