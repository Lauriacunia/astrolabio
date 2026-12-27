// European Portuguese names, copied from docs/parts-spec.md, section 5, where the sources are
// listed. `unverified` marks the names that no opened source prints.
//
// This is data, not page text: the geometry code takes names as input, and the specs and the
// review script read these names without Angular.

export interface Name {
  readonly text: string;
  readonly unverified?: true;
}

/** Stars by Hipparcos number. */
export const STAR_NAMES: Readonly<Record<number, Name>> = {
  21421: { text: 'Aldebarã' },
  50583: { text: 'Algieba', unverified: true },
  14576: { text: 'Algol' },
  31681: { text: 'Alhena', unverified: true },
  62956: { text: 'Alioth', unverified: true },
  67301: { text: 'Alkaid' },
  9640: { text: 'Almach' },
  26311: { text: 'Alnilam' },
  26727: { text: 'Alnitak' },
  46390: { text: 'Alphard', unverified: true },
  76267: { text: 'Alphecca', unverified: true },
  677: { text: 'Alpheratz', unverified: true },
  97649: { text: 'Altair' },
  69673: { text: 'Arcturo' },
  25336: { text: 'Bellatrix' },
  27989: { text: 'Betelgeuse' },
  24608: { text: 'Capela' },
  36850: { text: 'Castor' },
  102098: { text: 'Deneb' },
  3419: { text: 'Diphda', unverified: true },
  54061: { text: 'Dubhe', unverified: true },
  25428: { text: 'Elnath', unverified: true },
  9884: { text: 'Hamal', unverified: true },
  72607: { text: 'Kochab', unverified: true },
  113963: { text: 'Markab', unverified: true },
  28360: { text: 'Menkalinan' },
  5447: { text: 'Mirach', unverified: true },
  15863: { text: 'Mirfak', unverified: true },
  30324: { text: 'Mirzam' },
  11767: { text: 'Polar' },
  37826: { text: 'Pólux' },
  37279: { text: 'Procyon' },
  86032: { text: 'Rasalhague' },
  49669: { text: 'Régulo' },
  24436: { text: 'Rigel' },
  27366: { text: 'Saiph' },
  3179: { text: 'Schedar', unverified: true },
  32349: { text: 'Sírio' },
  65474: { text: 'Espiga' },
  91262: { text: 'Vega' },
  57632: { text: 'Denébola' },
};

/** Zodiac signs, from Aries. */
export const SIGN_NAMES: readonly string[] = [
  'Carneiro',
  'Touro',
  'Gémeos',
  'Caranguejo',
  'Leão',
  'Virgem',
  'Balança',
  'Escorpião',
  'Sagitário',
  'Capricórnio',
  'Aquário',
  'Peixes',
];

/** Month abbreviations from January, from Unicode CLDR 48, without full stops. */
export const MONTH_NAMES: readonly string[] = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

/** Circles of the plate and parts of the instrument. */
export const PART_NAMES = {
  tropicOfCancer: { text: 'Trópico de Câncer' },
  equator: { text: 'Equador' },
  tropicOfCapricorn: { text: 'Trópico de Capricórnio' },
  twilight: { text: 'Crepúsculo astronómico', unverified: true },
  rete: { text: 'Aranha', unverified: true },
  rule: { text: 'Régua', unverified: true },
  alidade: { text: 'Alidade' },
  shadowSquare: { text: 'Quadrado das sombras', unverified: true },
} as const satisfies Record<string, Name>;
