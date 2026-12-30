// The pages of reading matter: page 1 with the index, the two pages of assembly instructions and the
// time table with the first steps (docs/assembly-instructions.md). Positions are millimetres from
// the left and from the top of the paper.

import { brandMark } from './brand-mark';
import { CAPRICORN_RADIUS } from './constants';
import {
  FIGURE_LABELS,
  MONTHS,
  SHADOW_WARNING,
  assemblySteps,
  assemblyText,
  checksText,
  overviewText,
  timeTableText,
  type Step,
} from './data/instructions-text';
import { AUTHOR, DATA_CREDITS, NOTICE } from './data/page-text';
import { similarity, project, type Figure } from './figure-kit';
import { layersFigure, pinFigure, vaneFigure } from './figures-assembly';
import { longestDayFigure, starFigure, type LongestDay } from './figures-checks';
import { filmFigure, paperFigure, rulerFigure } from './figures-cutting';
import { placed } from './flat-geometry';
import { backFigure, withoutMarks, type Figure as Perspective } from './isometric';
import {
  columns,
  figureBlock,
  flow,
  paragraph,
  space,
  stack,
  table,
  type Block,
  type Column,
  type Rich,
} from './layout';
import { buildSheet, type Page } from './page';
import {
  READING_COLOURS,
  bracketed,
  disc,
  numberDot,
  rounded,
  segment,
  upright,
  words,
} from './page-kit';
import { fromCorner } from './paper';
import type { GroupPrimitive, PathCommand, Primitive, StyleName } from './primitives';
import type { Retes } from './retes';
import { group } from './shapes';
import { TABLE_DAYS, formatCell, formatTime, tableCell, type TablePlace } from './time-table';

const MARGIN = 15;
const RIGHT = 195;
const WIDTH = RIGHT - MARGIN;
const SMALL_SIZE = 2.6;
/** Instructions, about 8.5 pt. */
const STEP_SIZE = 3;
const STEP_LINE = 3.85;

export interface TextPage {
  page: Page;
  /** Height left at the foot of each of its columns, in millimetres. */
  free: number[];
}

const sheet = (elements: Primitive[], free: number[]): TextPage => ({
  page: buildSheet(elements, AUTHOR, READING_COLOURS),
  free,
});

interface Options {
  width: number;
  size?: number;
  lineHeight?: number;
  bold?: boolean;
  styles?: readonly [StyleName, StyleName];
}

const text = (content: Rich, options: Options): Block => paragraph(content, options);
const MUTED = ['muted', 'strong'] as const;
const ACCENT = ['accent', 'accent-strong'] as const;

/** `block` with `by` mm of room to its left. */
const indented = (block: Block, by: number): Block => columns({ ...space(0), width: by }, block, 0);

/** The notice and the data credits, small. */
const credits = (): Block =>
  stack(
    [NOTICE, DATA_CREDITS].map((runs) =>
      text(runs, { width: WIDTH, size: SMALL_SIZE, lineHeight: 3.3, styles: MUTED }),
    ),
    1.2,
  );

/** A drawing of a rete in the lines of page 1, `radius` mm around the point given. */
function smallRete(rete: GroupPrimitive, left: number, top: number, radius: number): Primitive[] {
  const fine = new Set<StyleName>(['rete-ecliptic-tick', 'dial-tick', 'mark']);
  const shapes = placed(withoutMarks(rete)).filter(
    (element) => element.kind !== 'text' && element.kind !== 'arc-text' && !fine.has(element.style),
  );
  const map = similarity(radius / CAPRICORN_RADIUS, fromCorner(left, top));
  return project(shapes, map, 'mini');
}

export interface OverviewValues {
  place: string;
  latitude: string;
  stars: number;
  openings: number;
  retes: Retes;
}

/** Where each part of page 1 starts. The text runs to the right of the upright hairline. */
const INDEX_PAGE = {
  left: 41,
  hairline: 36,
  header: 30,
  title: 20,
  intro: 34,
  settings: 46,
  boxes: { top: 49.5, height: 25.5, lefts: [41, 84, 151], widths: [40, 64, 44] },
  test: 79.5,
  columns: { number: 41, title: 64, paper: 128 },
  rowHeight: 9.4,
};

/** Page 1: what to know before printing, the index, the two retes and the materials. */
export function buildOverview(values: OverviewValues): TextPage {
  const content = overviewText(values);
  const { left, hairline, header, boxes } = INDEX_PAGE;
  const width = RIGHT - left;
  const elements: Primitive[] = [];
  const draw = (block: Block, at: number, from = left): number => {
    elements.push(...block.draw(from, at));
    return at + block.height;
  };
  const label = (value: string, top: number): void => {
    elements.push(words(value, left, top, { size: 3, style: 'accent' }));
  };

  const notes = credits();
  const notesTop = 281 - notes.height;

  const latitude = words(bracketed(values.latitude), RIGHT, INDEX_PAGE.title, {
    size: 2.6,
    style: 'accent',
    anchor: 'end',
  });
  elements.push(
    rounded(17, 170, 7, Math.min(99, notesTop - 174), 'tint', { radius: 0.5, filled: true }),
    segment([hairline, 6], [hairline, notesTop - 3]),
    segment([6, header], [204, header]),
    upright(content.vertical, 28.5, Math.min(266, notesTop - 8), 25, 'title'),
    group('brand', [
      ...brandMark(MARGIN + 2.5, 9),
      words('Astrolab', MARGIN + 6, 23, { size: 3.4, style: 'strong', anchor: 'middle' }),
    ]),
    words(content.title, left, INDEX_PAGE.title, {
      size: 7.5,
      style: 'title',
      width: width - 24,
    }),
    latitude,
  );

  draw(text(content.intro, { width, size: 3.1, lineHeight: 4.2 }), INDEX_PAGE.intro);
  label(content.settingsHeading, INDEX_PAGE.settings);

  content.settings.forEach(({ value, name, note }, i) => {
    const [x, w] = [boxes.lefts[i], boxes.widths[i]];
    elements.push(
      rounded(x, boxes.top, w, boxes.height, 'box'),
      words(value, x + 3, boxes.top + 7.5, { size: 11.5, style: 'accent-strong' }),
      words(name, x + 3, boxes.top + 15, { size: 3.3, style: 'strong', width: w - 5 }),
      ...text(note, { width: w - 4, size: 2.85, lineHeight: 3.35, styles: MUTED }).draw(
        x + 3,
        boxes.top + 17,
      ),
    );
  });
  // The boxes are joined by short lines that end in dots, and lead to the test.
  const middle = boxes.top + boxes.height / 2;
  for (const i of [1, 2]) {
    const x = boxes.lefts[i];
    elements.push(segment([x - 3, middle], [x, middle], 'box'), disc(x, middle, 0.9));
  }
  const under = boxes.top + boxes.height;

  const test = text(content.test, { width: width - 10, size: 3.2, lineHeight: 4.4 });
  elements.push(
    rounded(left, INDEX_PAGE.test, width, test.height + 5, 'tint', { filled: true }),
    segment([116, under], [116, INDEX_PAGE.test], 'box'),
    disc(116, INDEX_PAGE.test, 0.9),
  );
  let y = draw(test, INDEX_PAGE.test + 2.5, left + 5) + 6.5;

  const { number, title, paper } = INDEX_PAGE.columns;
  elements.push(
    words(content.columns.paper, paper, y, { size: 2.3, style: 'muted' }),
    words(content.columns.printer, RIGHT, y, { size: 2.3, style: 'muted', anchor: 'end' }),
  );
  y += 6;
  for (const row of content.index) {
    const printer = words(row.printer, RIGHT - 1.8, y, {
      size: 4,
      style: 'accent-strong',
      anchor: 'end',
    });
    const chip = printer.text.length * 2 + 4;
    elements.push(
      words(row.pages, number, y + 0.3, { size: 7, style: 'accent', width: 20 }),
      words(row.title, title, y - 1.9, { size: 3.9, style: 'strong' }),
      words(row.what, title, y + 2.4, { size: 2.85, style: 'muted' }),
      segment([title, y + 5.1], [title + 9, y + 5.1], 'box'),
      words(row.paper, paper, y, { size: 3, style: 'label' }),
      rounded(RIGHT - chip, y - 3, chip, 6, 'tint', { radius: 0.5, filled: true }),
      printer,
    );
    y += INDEX_PAGE.rowHeight;
  }

  y = draw(text(content.indexNote, { width, size: 2.75, lineHeight: 3.5, styles: MUTED }), y - 2.5);
  y += 2;
  elements.push(segment([left, y], [RIGHT, y]));
  y += 4;
  label(content.retesHeading, y);
  y += 3;

  const card = (width - 4) / 2;
  const inner = card - 27;
  const cards = content.retes.map((rete) =>
    stack(
      [
        text(`**${rete.name}**`, { width: inner, size: 3.8, lineHeight: 4.4 }),
        text(rete.page, { width: inner, size: 2.85, lineHeight: 3.7, styles: ACCENT }),
        text(rete.stars, { width: inner, size: 2.85, lineHeight: 3.4 }),
        text(rete.needs, { width: inner, size: 2.85, lineHeight: 3.4, styles: MUTED }),
        text(rete.work, { width: inner, size: 2.85, lineHeight: 3.4, styles: MUTED }),
        ...(rete.limit ? [text(rete.limit, { width: inner, size: 2.85, lineHeight: 3.4 })] : []),
      ],
      0.3,
    ),
  );
  const height = Math.max(...cards.map((c) => c.height)) + 3;
  cards.forEach((block, i) => {
    const x = left + i * (card + 4);
    elements.push(
      rounded(x, y, card, height, 'box'),
      ...smallRete(i ? values.retes.paper : values.retes.film, x + 13, y + height / 2, 11.5),
      ...block.draw(x + 25.5, y + 1.5),
    );
  });
  y += height + 3.5;

  label(content.materialsHeading, y);
  y += 3;
  const third = width / 3;
  const materials = content.materials.map(({ count, what }) =>
    columns(
      {
        width: 6,
        height: 0,
        draw: (x, top) => [words(count, x, top + 2.6, { size: 6, style: 'accent-strong' })],
      },
      text(what, { width: third - 8, size: 2.75, lineHeight: 3.35 }),
      0,
    ),
  );
  for (let row = 0; row < materials.length; row += 3) {
    const shown = materials.slice(row, row + 3);
    shown.forEach((material, i) => elements.push(...material.draw(left + i * third, y)));
    y += Math.max(...shown.map((m) => m.height)) + 1;
  }
  y = draw(
    stack(
      [content.also, content.tools, content.difficulty].map((value) =>
        text(value, { width, size: 2.75, lineHeight: 3.45 }),
      ),
      0.4,
    ),
    y,
  );
  if (y > notesTop - 2) {
    throw new RangeError(`Page 1 is too full by ${(y - notesTop + 2).toFixed(1)} mm`);
  }

  elements.push(
    segment([MARGIN, notesTop - 1.5], [RIGHT, notesTop - 1.5]),
    ...notes.draw(MARGIN, notesTop),
  );
  return sheet(elements, [notesTop - y]);
}

/** `{fig:1}` becomes the reference to figure 1. */
const references = (value: string): string =>
  value.replace(/\{fig:(\d)\}/g, (_, n: string) => ` (${FIGURE_LABELS.caption(Number(n))})`);

const COLUMN = { width: 85, lefts: [15, 110], indent: 11 };
/** A figure starts this far into its column. */
const FIGURE_INSET = 7;
const STEP_WIDTH = COLUMN.width - COLUMN.indent;

/** A warning on a pale lilac box with a violet border. */
function warningBox(warning: string, width: number, size = STEP_SIZE): Block {
  const inner = text(warning, { width: width - 6, size, lineHeight: size * 1.3, bold: true });
  const height = inner.height + 4;
  return {
    width,
    height,
    draw: (left, top) => [
      rounded(left, top, width, height, 'tint', { radius: 2, filled: true }),
      rounded(left, top, width, height, 'box-thick', { radius: 2 }),
      ...inner.draw(left + 3, top + 2),
    ],
  };
}

/** A piece of a step, which may go in a different column from the others. */
interface Piece {
  block: Block;
  /** The step it opens, which gets a numbered dot. */
  step?: number;
  /** Whether it goes on a pale lilac box, as the step for an adult. */
  adult?: boolean;
}

const HEADING = { size: 4.1, line: 5.2 };

/** A step in pieces: the heading stays with the first one. */
function stepBlocks(
  step: Step,
  number: number,
  figures: ReadonlyMap<number, Figure>,
  extra: Block | undefined,
): Piece[] {
  const body = (content: string): Block =>
    text(references(content), { width: STEP_WIDTH, size: STEP_SIZE, lineHeight: STEP_LINE });
  const pieces = step.paragraphs.map((entry, i) => {
    const { text: value, figure } =
      typeof entry === 'string' ? { text: entry, figure: undefined } : entry;
    const parts = [body(value)];
    // The warning stays with the paragraph before it, which it must not be parted from.
    const warning = i === step.paragraphs.length - 1 ? step.warning : undefined;
    if (warning) parts.push(warningBox(warning, STEP_WIDTH));
    const read = indented(stack(parts, 1.5), COLUMN.indent);
    if (!figure) return read;
    return stack([read, indented(figureBlock(figures.get(figure)!), FIGURE_INSET)], 1);
  });
  if (extra) pieces[0] = stack([pieces[0], indented(extra, COLUMN.indent)], 1);

  const after = step.afterHeading ? references(step.afterHeading) : '';
  const heading = indented(
    text(`**${step.heading}**${after}`, {
      width: STEP_WIDTH,
      size: HEADING.size,
      lineHeight: HEADING.line,
    }),
    COLUMN.indent,
  );
  const adult = JSON.stringify(step.paragraphs).includes('para um adulto.**');
  const [first, ...rest] = pieces;
  return [
    { block: stack([heading, first], 0.8), step: number, adult },
    ...rest.map((block) => ({ block, adult })),
  ];
}

/** Where the dot of a step is, from the left and the top of its column. */
const DOT = { left: 4, top: HEADING.line / 2, radius: 3.6 };
/** The dashed path: down the first column, up between the two and down the second. */
const ROUTE = { gutter: 105, bottom: 279, radius: 4 };

/** A line through the points, with round corners. */
function route(points: readonly (readonly [number, number])[], radius: number): Primitive {
  const at = ([x, y]: readonly [number, number]) => fromCorner(x, y);
  const towards = (
    [x, y]: readonly [number, number],
    [a, b]: readonly [number, number],
    by: number,
  ): [number, number] => {
    const length = Math.hypot(a - x, b - y) || 1;
    return [x + ((a - x) * by) / length, y + ((b - y) * by) / length];
  };
  const commands: PathCommand[] = [{ type: 'move', to: at(points[0]) }];
  for (let i = 1; i < points.length - 1; i++) {
    const [before, corner, after] = [points[i - 1], points[i], points[i + 1]];
    const reach = Math.min(
      radius,
      Math.hypot(corner[0] - before[0], corner[1] - before[1]) / 2,
      Math.hypot(after[0] - corner[0], after[1] - corner[1]) / 2,
    );
    const from = towards(corner, before, reach);
    const to = towards(corner, after, reach);
    commands.push(
      { type: 'line', to: at(from) },
      {
        type: 'curve',
        control1: at(towards(corner, before, reach * 0.45)),
        control2: at(towards(corner, after, reach * 0.45)),
        to: at(to),
      },
    );
  }
  commands.push({ type: 'line', to: at(points.at(-1)!) });
  return { kind: 'path', commands, style: 'path' };
}

export interface InstructionValues extends LongestDay {
  place: string;
  openings: number;
  sunset: string;
  /** The drawing of the paper rete, for figure 4. */
  paperRete: GroupPrimitive;
  /** The drawings of the front and the back, for those in perspective. */
  front: GroupPrimitive;
  back: GroupPrimitive;
}

/** The checks, in a box of their own. */
function checksBox(values: InstructionValues): Block {
  const checks = checksText(values);
  const width = COLUMN.width;
  const inner = width - 7;
  const body = (content: string, by: number): Block =>
    text(references(content), { width: inner - by, size: STEP_SIZE, lineHeight: STEP_LINE });
  const marked = (marker: (x: number, top: number) => Primitive[], content: string, by: number) =>
    columns({ width: by, height: 0, draw: marker }, body(content, by), 0);

  const content = stack(
    [
      text(`**${checks.heading}**`, {
        width: inner,
        size: 4.1,
        lineHeight: 5,
        styles: ACCENT,
      }),
      ...checks.checks.map((check, i) =>
        marked((x, top) => numberDot(i + 1, x + 1.8, top + STEP_LINE / 2, 1.8), check, 5.5),
      ),
      // The two readings of the last check, one step further in.
      ...checks.longestDay.map((line) =>
        indented(
          columns(
            { width: 3.5, height: 0, draw: (x, top) => [disc(x + 1, top + STEP_LINE / 2, 0.6)] },
            body(line, 9),
            0,
          ),
          5.5,
        ),
      ),
      text(checks.tolerance, { width: inner, size: STEP_SIZE, lineHeight: STEP_LINE }),
      warningBox(checks.warning, inner),
    ],
    1,
  );
  const height = content.height + 6;
  return {
    width,
    height,
    draw: (left, top) => [
      rounded(left, top, width, height, 'box'),
      ...content.draw(left + 3.5, top + 3),
    ],
  };
}

/** A drawing in perspective, `width` mm wide, as a block of its own. */
function drawing({ elements, width, height }: Perspective, wide: number, cut: number): Block {
  const scale = wide / width;
  return {
    width: wide,
    height: height * scale - 2 * cut,
    draw: (left, top) =>
      project(
        elements,
        similarity(scale, fromCorner(left + wide / 2, top + (height * scale) / 2 - cut)),
      ),
  };
}

export function buildInstructions(values: InstructionValues): [TextPage, TextPage] {
  const figures = new Map(
    [
      rulerFigure(FIGURE_LABELS),
      layersFigure(values.front, FIGURE_LABELS),
      filmFigure(FIGURE_LABELS),
      paperFigure(values.paperRete, FIGURE_LABELS),
      vaneFigure(FIGURE_LABELS),
      pinFigure(FIGURE_LABELS),
    ].map((shown) => [shown.number, shown]),
  );
  const pieces = assemblySteps(values.openings).flatMap((step, i) =>
    // The back, under step 2.
    stepBlocks(step, i + 1, figures, i === 1 ? drawing(backFigure(values), 46, 4) : undefined),
  );
  const last: Piece[] = [
    { block: checksBox(values) },
    { block: indented(figureBlock(longestDayFigure(values, FIGURE_LABELS)), FIGURE_INSET) },
  ];
  const all = [...pieces, ...last];

  const top = 35;
  // The first page keeps room for the line that leads to the second.
  const places: Column[] = [273, 270, 277, 281].map((bottom, i) => ({
    left: COLUMN.lefts[i % 2],
    top,
    bottom,
  }));
  const flowed = flow(
    all.map((piece) => piece.block),
    places,
    2,
  );
  const around = assemblyText(values.place);

  const pageOf = (page: 0 | 1): TextPage => {
    const onPage = all
      .map((piece, i) => ({ ...piece, ...flowed.places[i] }))
      .filter(({ column }) => Math.floor(column / 2) === page);
    const steps = onPage.flatMap(({ step }) => (step ? [step] : []));
    const dots = (side: number) =>
      onPage.flatMap(({ step, column, top: at }) =>
        step && column % 2 === side
          ? [{ step, x: COLUMN.lefts[side] + DOT.left, y: at + DOT.top }]
          : [],
      );

    // One pale box behind all the pieces of a step for an adult that share a column.
    const tints = [...new Set(onPage.filter((p) => p.adult).map((p) => p.column))].map((column) => {
      const boxed = onPage.filter((p) => p.adult && p.column === column);
      const from = boxed[0].top - 1.5;
      const to = boxed.at(-1)!.top + boxed.at(-1)!.block.height + 1.5;
      return rounded(COLUMN.lefts[column % 2] - 2.5, from, COLUMN.width + 2.5, to - from, 'tint', {
        filled: true,
      });
    });

    const [first, second] = [dots(0), dots(1)];
    const path: (readonly [number, number])[] = [];
    if (first.length) {
      path.push([first[0].x, first[0].y]);
      if (second.length) {
        path.push(
          [first[0].x, ROUTE.bottom],
          [ROUTE.gutter, ROUTE.bottom],
          [ROUTE.gutter, second[0].y],
          [second[0].x, second[0].y],
        );
      }
      const end = (second.length ? second : first).at(-1)!;
      path.push([end.x, end.y]);
    }

    const next: Primitive[] = page
      ? []
      : [
          segment([130, 276.5], [186, 276.5], 'path'),
          route(
            [
              [183.5, 274.8],
              [186.5, 276.5],
              [183.5, 278.2],
            ],
            0,
          ),
          words(around.next, 158, 273.5, { size: 3, style: 'accent', anchor: 'middle' }),
        ];

    return sheet(
      [
        words(around.title, MARGIN, 18, { size: 13, style: 'accent-strong' }),
        words(around.place.toUpperCase(), RIGHT, 13, { size: 2.6, style: 'accent', anchor: 'end' }),
        words(bracketed(around.steps(Math.min(...steps), Math.max(...steps))), RIGHT, 20, {
          size: 2.6,
          anchor: 'end',
        }),
        segment([6, 30], [204, 30]),
        ...tints,
        ...(path.length > 1 ? [route(path, ROUTE.radius)] : []),
        ...[...first, ...second].flatMap(({ step, x, y }) => numberDot(step, x, y, DOT.radius)),
        ...flowed.elements[2 * page],
        ...flowed.elements[2 * page + 1],
        ...next,
      ],
      flowed.free.slice(2 * page, 2 * page + 2),
    );
  };

  return [pageOf(0), pageOf(1)];
}

export interface TimeTableValues extends TablePlace {
  place: string;
}

/** The solar time of the worked example, on 11 August: 15:20, in minutes. */
const EXAMPLE_MINUTES = 15 * 60 + 20;

export function buildTimeTable({ place, ...where }: TimeTableValues): TextPage {
  const [correction] = tableCell(where, 8, 11);
  const content = timeTableText({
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
    widths: [18, 25, 25, 25, 25, 25, 37],
    size: 3.4,
    lineHeight: 4.2,
    padding: 0.35,
    align: 'center',
    boldFirstRow: true,
    boldFirstColumn: true,
    thickAbove: [4, 10],
  });
  const rowHeight = corrections.height / rows.length;
  const shaded: Block = {
    ...corrections,
    draw: (left, top) => [
      // The months of summer time, on a pale band.
      rounded(left, top + 4 * rowHeight, WIDTH, 6 * rowHeight, 'tint', {
        radius: 0.2,
        filled: true,
      }),
      ...corrections.draw(left, top),
    ],
  };

  const body = (value: string, width = WIDTH): Block =>
    text(references(value), { width, size: 3.1, lineHeight: 4.1 });
  const heading = (value: string, width = WIDTH): Block =>
    text(`**${value}**`, { width, size: 4.1, lineHeight: 5.2, styles: ACCENT });
  const steps = content.steps.map((step, i) =>
    columns(
      {
        width: 7,
        height: 0,
        draw: (x, top) => numberDot(i + 1, x + 2.2, top + 2.05, 2.1),
      },
      body(step, WIDTH - 7),
      0,
    ),
  );
  const figure = figureBlock(starFigure(FIGURE_LABELS));
  const missing = WIDTH - figure.width - 6;

  const notes = credits();
  const notesTop = 281 - notes.height;
  const top = 36;
  const { elements, free } = flow(
    [
      stack(
        [
          text(`**${content.heading}**`, { width: WIDTH, size: 4.6, lineHeight: 5.6 }),
          body(content.intro),
        ],
        1,
      ),
      shaded,
      stack([body(content.clockChange), body(content.example), body(content.accuracy)], 1),
      warningBox(SHADOW_WARNING, WIDTH, 3.6),
      stack([heading(content.stepsHeading), ...steps, body(content.later)], 0.8),
      // Figure 8 shows how a star is measured, the first of the first steps.
      columns(
        figure,
        stack(
          [space(8), heading(content.missingHeading, missing), body(content.missing, missing)],
          1,
        ),
        6,
      ),
    ],
    [{ left: MARGIN, top, bottom: notesTop - 3 }],
    2.6,
  );

  return sheet(
    [
      words(content.title, MARGIN, 18, { size: 13, style: 'accent-strong' }),
      words(content.place.toUpperCase(), RIGHT, 13, { size: 2.6, style: 'accent', anchor: 'end' }),
      segment([6, 30], [204, 30]),
      ...elements[0],
      segment([MARGIN, notesTop - 1.5], [RIGHT, notesTop - 1.5]),
      ...notes.draw(MARGIN, notesTop),
    ],
    free,
  );
}
