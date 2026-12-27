// Against the values of docs/assembly-instructions.md: "Expected values for tests" (JPL Horizons)
// and "Checked values".

import { Body, HourAngle, Observer, SearchAltitude, SearchHourAngle } from 'astronomy-engine';

import data from './data/municipalities.json';
import { timeTableText } from './data/instructions-text';
import type { Municipality } from './data/types';
import {
  TABLE_DAYS,
  formatCell,
  longestDay,
  tableCell,
  winterCorrection,
  type TablePlace,
} from './time-table';

const municipalities = data as Municipality[];
const bySlug = (slug: string) => municipalities.find((m) => m.slug === slug)!;
const places = ['porto', 'ponta-delgada', 'funchal'].map(bySlug);

/** Month, day, and the winter correction of Porto, Ponta Delgada and Funchal, in minutes. */
const HORIZONS = [
  [1, 1, 37.96, 46.19, 71.15],
  [2, 11, 48.63, 56.87, 81.82],
  [3, 26, 40.05, 48.29, 73.25],
  [4, 16, 34.21, 42.44, 67.4],
  [5, 16, 30.84, 39.07, 64.03],
  [6, 21, 36.31, 44.55, 69.51],
  [7, 26, 41.01, 49.24, 74.2],
  [8, 11, 39.64, 47.88, 72.84],
  [10, 26, 18.39, 26.62, 51.58],
  [11, 1, 18.01, 26.25, 51.21],
  [12, 26, 35.06, 43.29, 68.25],
] as const;

const PRINTED = [
  [1, 1, '0:38', '0:46', '1:11'],
  [3, 26, '0:40 → 1:40', '0:48 → 1:48', '1:13 → 2:13'],
  [6, 21, '1:36', '1:45', '2:10'],
  [8, 11, '1:40', '1:48', '2:13'],
  [10, 26, '1:18 → 0:18', '1:27 → 0:27', '1:52 → 0:52'],
  [11, 1, '0:18', '0:26', '0:51'],
] as const;

/** The table of Porto as printed in section 6, columns 1 to 26. */
const PORTO = [
  '0:38 0:40 0:42 0:44 0:46 0:47',
  '0:48 0:48 0:49 0:48 0:48 0:47',
  '0:47 0:46 0:44 0:43 0:42 0:40 → 1:40',
  '1:38 1:37 1:35 1:34 1:33 1:32',
  '1:32 1:31 1:31 1:31 1:31 1:32',
  '1:32 1:33 1:34 1:35 1:36 1:37',
  '1:38 1:39 1:40 1:41 1:41 1:41',
  '1:41 1:40 1:40 1:39 1:38 1:36',
  '1:34 1:33 1:31 1:29 1:27 1:26',
  '1:24 1:23 1:21 1:20 1:19 1:18 → 0:18',
  '0:18 0:18 0:18 0:19 0:20 0:22',
  '0:24 0:26 0:28 0:30 0:33 0:35',
];

describe('time table', () => {
  it.each(HORIZONS)('matches JPL Horizons within 0.1 min on %i/%i', (month, day, ...wanted) => {
    places.forEach((place, i) => {
      expect(Math.abs(winterCorrection(place, month, day) - wanted[i])).toBeLessThanOrEqual(0.1);
    });
  });

  it.each(PRINTED)('prints the cells of %i/%i', (month, day, ...wanted) => {
    expect(places.map((place) => formatCell(tableCell(place, month, day)))).toEqual(wanted);
  });

  it('prints the whole table of Porto', () => {
    const rows = PORTO.map((_, i) =>
      TABLE_DAYS.map((day) => formatCell(tableCell(bySlug('porto'), i + 1, day))).join(' '),
    );

    expect(rows).toEqual(PORTO);
  });

  it('does not depend on the time zone of the computer', () => {
    const spy = vi.spyOn(Intl, 'DateTimeFormat');

    tableCell(bySlug('porto') as TablePlace, 7, 1);

    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('gives a positive correction everywhere, all year', () => {
    const cells = municipalities.flatMap((m) =>
      PORTO.flatMap((_, i) => TABLE_DAYS.flatMap((day) => tableCell(m, i + 1, day))),
    );

    expect(Math.min(...cells)).toBeGreaterThan(0);
  });
});

describe('the longest day', () => {
  it.each([
    [32.65043, 81, '4:55', '19:05'],
    [37.73952, 76, '4:42', '19:18'],
    [38.70804, 75, '4:39', '19:21'],
    [41.1485, 72, '4:31', '19:29'],
    [41.80716, 72, '4:29', '19:31'],
    [42.11337, 71, '4:28', '19:32'],
  ])('at %f°', (latitude, altitude, sunrise, sunset) => {
    expect(longestDay(latitude)).toEqual({ altitude, sunrise, sunset });
  });
});

// Independent of time-table.ts: the Sun from astronomy-engine and the clocks from the time zone
// data of the runtime.

/** Apparent solar time at a place and instant, in hours. */
const solarHours = (observer: Observer, instant: Date): number =>
  (HourAngle(Body.Sun, instant, observer) + 12) % 24;

const formats = new Map<string, Intl.DateTimeFormat>();
/** Hours that the clocks of a zone are ahead of UTC at 12:00 UT. */
function clockOffset(timeZone: string, noon: number): number {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });
    formats.set(timeZone, format);
  }
  return Number(format.format(noon)) - 12;
}

/** Every day of 2027 to 2034, with apparent minus mean solar time at 12:00 UT, in minutes. */
function everyDay() {
  const greenwich = new Observer(0, 0, 0);
  const days: { year: number; month: number; day: number; noon: number; equation: number }[] = [];
  for (let noon = Date.UTC(2027, 0, 1, 12); noon < Date.UTC(2035, 0, 1); noon += 86_400_000) {
    const date = new Date(noon);
    days.push({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      noon,
      equation: (solarHours(greenwich, date) - 12) * 60,
    });
  }
  return days;
}

const tableOf = (place: TablePlace): number[][][] =>
  Array.from({ length: 12 }, (_, i) => TABLE_DAYS.map((day) => tableCell(place, i + 1, day)));

describe('the time table against the real clocks', () => {
  const days = everyDay();

  /**
   * The value that a reader takes from the table, by the printed rule: the nearest date, and in
   * the last week of March and October the column of the 26th, by which side of the change.
   */
  function read(table: number[][][], timeZone: string, date: (typeof days)[number]): number[] {
    const { year, month, day } = date;
    if ((month === 3 || month === 10) && day >= 24) {
      const cell = table[month - 1][TABLE_DAYS.indexOf(26)];
      // The second value counts from the day on which the clocks change.
      const changed =
        clockOffset(timeZone, date.noon) !==
        clockOffset(timeZone, Date.UTC(year, month - 1, 23, 12));
      return [cell[changed ? 1 : 0]];
    }
    const columns = TABLE_DAYS.map((column, j) => ({
      away: Math.abs(day - column),
      value: table[month - 1][j][0],
    }));
    const nextFirst = Date.UTC(year, month, 1, 12);
    columns.push({ away: (nextFirst - date.noon) / 86_400_000, value: table[month % 12][0][0] });
    const nearest = Math.min(...columns.map((c) => c.away));
    return columns.filter((c) => c.away === nearest).map((c) => c.value);
  }

  it.each(['porto', 'ponta-delgada', 'funchal', 'santa-cruz-das-flores', 'miranda-do-douro'])(
    'prints both values of the days of change in the order of the clocks, in %s',
    (slug) => {
      const place = bySlug(slug);
      for (const month of [3, 10]) {
        const printed = tableCell(place, month, 26);
        for (const year of [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034]) {
          [23, 31].forEach((day, i) => {
            const date = days.find((d) => d.year === year && d.month === month && d.day === 26)!;
            const offset = clockOffset(place.timeZone, Date.UTC(year, month - 1, day, 12));
            const wanted = 60 * offset - 4 * place.longitude - date.equation;
            expect(Math.abs(printed[i] - wanted), `${year}-${month}, value ${i}`).toBeLessThan(1);
          });
        }
      }
    },
  );

  // The page says «A tabela acerta a menos de 3 minutos».
  it('is as accurate as the page says, in every municipality and on every day', () => {
    const { accuracy } = timeTableText({
      place: '',
      example: { correction: '', clock: '' },
    });
    const claimed = Number(/menos de (\d+) minutos/.exec(accuracy)![1]);

    const worse = municipalities.flatMap((place) => {
      const table = tableOf(place);
      let worst = { error: 0, on: '' };
      for (const date of days) {
        const truth =
          60 * clockOffset(place.timeZone, date.noon) - 4 * place.longitude - date.equation;
        // Where two columns are as near, a reader may take either: the worse one counts.
        const error = Math.max(
          ...read(table, place.timeZone, date).map((v) => Math.abs(v - truth)),
        );
        if (error > worst.error) {
          worst = { error, on: `${date.year}-${date.month}-${date.day}` };
        }
      }
      return worst.error < claimed
        ? []
        : [`${place.name}: ${worst.error.toFixed(2)} min on ${worst.on}`];
    });

    expect(worse).toEqual([]);
  });

  it('writes every cell of every municipality as h:mm, with minutes below 60', () => {
    const odd = municipalities.flatMap((place) =>
      tableOf(place)
        .flat()
        .map(formatCell)
        .filter((cell) => !/^[0-2]:[0-5]\d( → [0-2]:[0-5]\d)?$/.test(cell)),
    );

    expect(odd).toEqual([]);
  });

  describe('on a computer far from Portugal', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('prints the same table and the same longest day', () => {
      const porto = bySlug('porto');
      const printed = () => [tableOf(porto), longestDay(porto.latitude)];
      vi.stubEnv('TZ', 'Pacific/Kiritimati');
      const east = { values: printed(), offset: new Date(2027, 0, 1).getTimezoneOffset() };
      vi.stubEnv('TZ', 'America/Adak');

      expect(new Date(2027, 0, 1).getTimezoneOffset()).not.toBe(east.offset);
      expect(printed()).toEqual(east.values);
    });
  });
});

describe('the longest day against astronomy-engine', () => {
  it('prints the altitude and the hours of every municipality', () => {
    const wrong = municipalities.flatMap(({ name, latitude, longitude }) => {
      const observer = new Observer(latitude, longitude, 0);
      const start = new Date(Date.UTC(2027, 5, 21));
      const [rise, set] = [1, -1].map((direction) => {
        const found = SearchAltitude(Body.Sun, observer, direction, start, 1.5, 0)!;
        return solarHours(observer, found.date) * 60;
      });
      const noon = SearchHourAngle(Body.Sun, observer, 0, start).hor.altitude;
      const printed = longestDay(latitude);
      const minutes = (value: string) => {
        const [h, m] = value.split(':').map(Number);
        return 60 * h + m;
      };
      const good =
        Math.abs(minutes(printed.sunrise) - rise) < 1 &&
        Math.abs(minutes(printed.sunset) - set) < 1 &&
        Math.abs(printed.altitude - noon) < 0.52;
      return good ? [] : [`${name}: ${JSON.stringify(printed)} ${rise} ${set} ${noon}`];
    });

    expect(wrong).toEqual([]);
  });
});
