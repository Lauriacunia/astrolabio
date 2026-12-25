// Shape of the JSON files in this folder. Sources and field meanings: docs/data/README.md.
//
// Nothing on the page imports the data yet. It is meant to be loaded with dynamic imports, such as
// `import('./astrolabe/data/stars.json')`, so that each file becomes its own lazy chunk and stays
// out of the initial bundle.

export type Region = 'mainland' | 'madeira' | 'azores';

export type TimeZoneName = 'Europe/Lisbon' | 'Atlantic/Madeira' | 'Atlantic/Azores';

export interface Municipality {
  slug: string;
  name: string;
  code: string;
  region: Region;
  districtOrIsland: string;
  /** Degrees, north positive. */
  latitude: number;
  /** Degrees, east positive. */
  longitude: number;
  timeZone: TimeZoneName;
  coordinateSource: string;
}

export type ReteOption = 'film' | 'paper';

export interface Star {
  /** Hipparcos number. */
  id: number;
  name: string | null;
  designation: string;
  constellation: string;
  magnitude: number;
  /** Degrees, J2030.0. */
  rightAscension: number;
  /** Degrees, J2030.0. */
  declination: number;
  rete: ReteOption[];
}

export interface ConstellationLines {
  constellation: string;
  /** Pairs of star ids. */
  segments: [number, number][];
}

export interface StarCatalogue {
  epoch: number;
  equinox: number;
  frame: string;
  units: { rightAscension: string; declination: string; magnitude: string };
  source: string;
  stars: Star[];
  constellationLines: ConstellationLines[];
}
