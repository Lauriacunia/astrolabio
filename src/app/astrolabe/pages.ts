// The pages of the PDF for one municipality, by name and in print order.

import { buildBack } from './back';
import { toRadians } from './constants';
import { paperReteCounts } from './counts';
import { buildCover } from './cover';
import { MONTH_NAMES, PART_NAMES, SIGN_NAMES } from './data/names';
import { SUN_WARNING, VANE_NAMES, pageTexts } from './data/page-text';
import type { Municipality } from './data/types';
import { formatLatitude } from './format';
import { buildFront, type FrontLabels } from './front';
import { buildDiscPage, buildPartsPage, numbered, type Page } from './page';
import { PAGE_NAMES, pageNumber, type PageName } from './page-order';
import type { Retes } from './retes';
import { buildAlidade, buildRule, buildVane } from './rule-alidade';
import { buildInstructions, buildOverview, buildTimeTable } from './text-pages';
import { longestDay } from './time-table';

/** The only parts of a municipality that the pages depend on. */
export type Place = Pick<Municipality, 'name' | 'latitude' | 'longitude' | 'timeZone'>;

/** The texts written on the plate of the front. */
export function frontLabels({ name, latitude }: Pick<Place, 'name' | 'latitude'>): FrontLabels {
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

export type { PageName } from './page-order';

export function buildPages(
  place: Place,
  retes: Retes,
  /** How the page titles name the municipality: see `titlePlace`. */
  titleName = place.name,
): Record<PageName, Page> {
  const front = buildFront({ latitude: toRadians(place.latitude), labels: frontLabels(place) });
  const back = buildBack({
    labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: SUN_WARNING },
  });
  const text = pageTexts(titleName);
  const counts = paperReteCounts(retes.paper);
  const latitude = formatLatitude(place.latitude);
  const overview = buildOverview({ place: titleName, latitude, retes, ...counts });
  const cover = buildCover({
    place: titleName,
    latitude,
    parts: {
      front,
      rete: retes.film,
      rule: buildRule({ name: PART_NAMES.rule.text }),
      alidade: buildAlidade({ name: PART_NAMES.alidade.text }),
      pinholeVane: buildVane('pinhole', VANE_NAMES.pinhole),
      targetVane: buildVane('target', VANE_NAMES.target),
    },
  });
  const [assembly1, assembly2] = buildInstructions({
    place: titleName,
    openings: counts.openings,
    latitude: place.latitude,
    paperRete: retes.paper,
    front,
    back,
    ...longestDay(place.latitude),
  });
  const timeTable = buildTimeTable({
    place: titleName,
    longitude: place.longitude,
    timeZone: place.timeZone,
  });

  const pages: Record<PageName, Page> = {
    cover,
    overview: overview.page,
    front: buildDiscPage({ drawing: front, text: text.front }),
    back: buildDiscPage({ drawing: back, text: text.back }),
    filmRete: buildDiscPage({ drawing: retes.film, text: text.rete }),
    paperRete: buildDiscPage({ drawing: retes.paper, text: text.paperRete }),
    parts: buildPartsPage({
      labels: {
        rule: PART_NAMES.rule.text,
        alidade: PART_NAMES.alidade.text,
        pinholeVane: VANE_NAMES.pinhole,
        targetVane: VANE_NAMES.target,
      },
      text: text.parts,
    }),
    assembly1: assembly1.page,
    assembly2: assembly2.page,
    timeTable: timeTable.page,
  };
  // In print order, each with its number but the cover.
  return Object.fromEntries(
    PAGE_NAMES.map((name) => {
      const number = pageNumber(name);
      return [name, number ? numbered(pages[name], number) : pages[name]];
    }),
  ) as Record<PageName, Page>;
}
