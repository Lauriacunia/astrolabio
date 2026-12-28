// The pages of reading matter: page 1 with the index, the two pages of assembly instructions and the time
// table with the first steps (docs/assembly-instructions.md).

import { brandSignature } from './brand-mark';
import {
  FIGURE_LABELS,
  MONTHS,
  SHADOW_WARNING,
  assemblySteps,
  checksText,
  instructionsTitle,
  overviewText,
  timeTableText,
  type Step,
} from './data/instructions-text';
import { AUTHOR, DATA_CREDITS, NOTICE } from './data/page-text';
import type { Figure } from './figure-kit';
import { layersFigure, pinFigure, vaneFigure } from './figures-assembly';
import { longestDayFigure, starFigure, type LongestDay } from './figures-checks';
import { filmFigure, paperFigure, rulerFigure } from './figures-cutting';
import {
  columns,
  figureBlock,
  flow,
  frame,
  list,
  paragraph,
  space,
  stack,
  table,
  type Block,
  type Column,
  type Flowed,
} from './layout';
import { PAGE, buildSheet, type Page } from './page';
import type { GroupPrimitive } from './primitives';
import { TABLE_DAYS, formatCell, formatTime, tableCell, type TablePlace } from './time-table';

const MARGIN = 15;
const WIDTH = PAGE.width - 2 * MARGIN;
const TOP = 10;
/** Above the author line. */
const BOTTOM = 286;
const COLUMN_GAP = 6;
const COLUMN_WIDTH = (WIDTH - COLUMN_GAP) / 2;

const TITLE_SIZE = 4.4;
const COVER_TITLE_SIZE = 7;
const HEADING_SIZE = 4;
const SETTINGS_SIZE = 4.4;
const SMALL_SIZE = 2.6;

export interface TextPage {
  page: Page;
  /** Height left at the foot of each of its columns, in millimetres. */
  free: number[];
}

const sheet = (elements: Flowed['elements'][number], free: number[]): TextPage => ({
  page: buildSheet(elements, AUTHOR),
  free,
});

const fullPage: Column = { left: MARGIN, top: TOP, bottom: BOTTOM };

const full = (content: Parameters<typeof paragraph>[0], size?: number, bold?: boolean): Block =>
  paragraph(content, { width: WIDTH, size, bold });

/** The notice and the data credits, small. */
const credits = (): Block => stack([full(NOTICE, SMALL_SIZE), full(DATA_CREDITS, SMALL_SIZE)], 1.5);

/** One page, filled from the top. */
function singlePage(blocks: readonly Block[], gap: number): TextPage {
  const { elements, free } = flow(blocks, [fullPage], gap);
  return sheet(elements[0], free);
}

export interface OverviewValues {
  place: string;
  stars: number;
  openings: number;
}

/** The title of page 1, with the signature of Astrolab at the right margin. */
function signedTitle(title: string): Block {
  const line = full(title, COVER_TITLE_SIZE, true);
  return {
    width: WIDTH,
    height: line.height,
    draw: (left, top) => [
      ...line.draw(left, top),
      brandSignature(left + WIDTH, top + line.height / 2, {
        lineSize: COVER_TITLE_SIZE,
        nameSize: HEADING_SIZE,
      }),
    ],
  };
}

/** Page 1: what to know before printing, the index, the two retes and the materials. */
export function buildOverview(values: OverviewValues): TextPage {
  const text = overviewText(values);
  const settings = frame(
    (width) =>
      stack(
        [
          paragraph(text.settingsHeading, { width, size: SETTINGS_SIZE, bold: true }),
          list(text.settings, { width, size: SETTINGS_SIZE, gap: 0.8 }),
          paragraph(text.test, { width, size: SETTINGS_SIZE }),
        ],
        2,
      ),
    { width: WIDTH, thick: true, padding: 4 },
  );
  const heading = (value: string): Block => full(value, HEADING_SIZE, true);

  return singlePage(
    [
      stack([signedTitle(text.title), full(text.intro)], 1),
      settings,
      stack(
        [
          heading(text.indexHeading),
          table(text.index, { widths: [20, 78, 56, 26], padding: 0.5, boldFirstRow: true }),
          full(text.indexNote),
        ],
        1,
      ),
      stack(
        [
          heading(text.retesHeading),
          table(text.retes, { widths: [30, 75, 75], boldFirstRow: true, boldFirstColumn: true }),
        ],
        1.5,
      ),
      stack(
        [
          heading(text.materialsHeading),
          list(text.materials, { width: WIDTH }),
          full(text.tools),
          full(text.difficulty),
        ],
        1,
      ),
      credits(),
    ],
    2.5,
  );
}

/** `{fig:1}` becomes the reference to figure 1. */
const references = (value: string): string =>
  value.replace(/\{fig:(\d)\}/g, (_, n: string) => ` (${FIGURE_LABELS.caption(Number(n))})`);

const STEP_INDENT = 5;

/** A step in pieces that may go in different columns: the heading stays with the first one. */
function stepBlocks(step: Step, number: number, figures: ReadonlyMap<number, Figure>): Block[] {
  const width = COLUMN_WIDTH - STEP_INDENT;
  const body = (content: string): Block => paragraph(references(content), { width });
  const indented = (marker: Block, block: Block): Block => columns(marker, block, 0);
  const noMarker: Block = { ...space(0), width: STEP_INDENT };

  const pieces = step.paragraphs.map((entry, i) => {
    const { text, figure } = typeof entry === 'string' ? { text: entry, figure: undefined } : entry;
    const parts = [body(text)];
    // The warning stays with the paragraph before it, which it must not be parted from.
    const warning = i === step.paragraphs.length - 1 ? step.warning : undefined;
    if (warning) {
      parts.push(
        frame((inner) => paragraph(warning, { width: inner, bold: true }), { width, thick: true }),
      );
    }
    if (figure) parts.push(figureBlock(figures.get(figure)!));
    return stack(parts, 1.5);
  });

  const after = step.afterHeading ? references(step.afterHeading) : '';
  const heading = paragraph(`**${step.heading}**${after}`, { width });
  const [first, ...rest] = pieces;
  return [
    indented(paragraph(`**${number}.**`, { width: STEP_INDENT }), stack([heading, first], 1)),
    ...rest.map((piece) => indented(noMarker, piece)),
  ];
}

export interface InstructionValues extends LongestDay {
  place: string;
  openings: number;
  sunset: string;
  /** The drawing of the paper rete, for figure 4. */
  paperRete: GroupPrimitive;
}

export function buildInstructions(values: InstructionValues): [TextPage, TextPage] {
  const figures = new Map(
    [
      rulerFigure(FIGURE_LABELS),
      layersFigure(FIGURE_LABELS),
      filmFigure(FIGURE_LABELS),
      paperFigure(values.paperRete, FIGURE_LABELS),
      vaneFigure(FIGURE_LABELS),
      pinFigure(FIGURE_LABELS),
    ].map((shown) => [shown.number, shown]),
  );
  const steps = assemblySteps(values.openings).flatMap((step, i) =>
    stepBlocks(step, i + 1, figures),
  );
  const checks = checksText(values);
  const box = frame(
    (width) =>
      stack(
        [
          paragraph(checks.heading, { width, size: HEADING_SIZE, bold: true }),
          list(checks.checks.map(references), { width, numbered: true, gap: 1 }),
          columns(
            { ...space(0), width: 5 },
            list(checks.longestDay, { width: width - 5, indent: 4, gap: 0.5 }),
            0,
          ),
          paragraph(checks.tolerance, { width }),
          frame((inner) => paragraph(checks.warning, { width: inner }), {
            width,
            thick: true,
            padding: 2,
          }),
        ],
        1.5,
      ),
    { width: COLUMN_WIDTH },
  );

  const title = paragraph(instructionsTitle(values.place), {
    width: WIDTH,
    size: TITLE_SIZE,
    bold: true,
  });
  const top = TOP + title.height + 3;
  const places = [0, 1].flatMap(() =>
    [0, 1].map((i) => ({
      left: MARGIN + i * (COLUMN_WIDTH + COLUMN_GAP),
      top,
      bottom: BOTTOM,
    })),
  );
  const { elements, free } = flow(
    [...steps, box, figureBlock(longestDayFigure(values, FIGURE_LABELS))],
    places,
    2.5,
  );
  const pageOf = (first: number): TextPage =>
    sheet(
      [...title.draw(MARGIN, TOP), ...elements[first], ...elements[first + 1]],
      free.slice(first, first + 2),
    );

  return [pageOf(0), pageOf(2)];
}

export interface TimeTableValues extends TablePlace {
  place: string;
}

/** The solar time of the worked example, on 11 August: 15:20, in minutes. */
const EXAMPLE_MINUTES = 15 * 60 + 20;

export function buildTimeTable({ place, ...where }: TimeTableValues): TextPage {
  const [correction] = tableCell(where, 8, 11);
  const text = timeTableText({
    place,
    example: {
      correction: formatTime(correction),
      clock: formatTime((EXAMPLE_MINUTES + correction) % (24 * 60)),
    },
  });
  const rows = [
    ['', ...TABLE_DAYS.map(String)],
    ...MONTHS.map((month, i) => [
      month,
      ...TABLE_DAYS.map((day) => formatCell(tableCell(where, i + 1, day))),
    ]),
  ];
  // Summer time runs from April to September: a thick line above April and below September.
  const corrections = table(rows, {
    widths: [16, 22, 22, 22, 22, 22, 34],
    lineHeight: 4.2,
    padding: 0.4,
    align: 'center',
    boldFirstRow: true,
    boldFirstColumn: true,
    thickAbove: [4, 10],
  });
  const warning = frame((width) => paragraph(SHADOW_WARNING, { width, bold: true }), {
    width: WIDTH,
    thick: true,
    padding: 2,
  });
  const centred = columns({ ...space(0), width: (WIDTH - corrections.width) / 2 }, corrections, 0);

  return singlePage(
    [
      stack([full(text.heading, TITLE_SIZE, true), full(text.intro)], 1.5),
      centred,
      full(text.clockChange),
      full(text.example),
      full(text.accuracy),
      warning,
      stack(
        [
          full(text.stepsHeading, HEADING_SIZE, true),
          list(text.steps.map(references), { width: WIDTH, numbered: true, gap: 0.5 }),
          full(text.later),
        ],
        1.5,
      ),
      // Figure 8 shows how a star is measured, the first of the first steps.
      figureBlock(starFigure(FIGURE_LABELS)),
      stack([full(text.missingHeading, HEADING_SIZE, true), full(text.missing)], 1),
      credits(),
    ],
    2.5,
  );
}
