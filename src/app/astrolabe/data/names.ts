// Names in the three languages of the app, copied from docs/parts-spec.md, section 5, where the
// sources are listed. `unverified` marks the languages for which no opened source prints the name.
//
// This is data, not page text: the geometry code takes names as input and must not import Angular,
// and every language has to be readable at once by the specs and the review script. The app picks
// a language from Angular's LOCALE_ID, which its localized builds set.

export type NameLocale = 'pt-PT' | 'es' | 'en';

export interface Name extends Readonly<Record<NameLocale, string>> {
  readonly unverified?: readonly NameLocale[];
}

/** Stars by Hipparcos number. */
export const STAR_NAMES: Readonly<Record<number, Name>> = {
  21421: { 'pt-PT': 'Aldebarã', es: 'Aldebarán', en: 'Aldebaran' },
  50583: { 'pt-PT': 'Algieba', es: 'Algieba', en: 'Algieba', unverified: ['pt-PT', 'es'] },
  14576: { 'pt-PT': 'Algol', es: 'Algol', en: 'Algol' },
  31681: { 'pt-PT': 'Alhena', es: 'Alhena', en: 'Alhena', unverified: ['pt-PT'] },
  62956: { 'pt-PT': 'Alioth', es: 'Alioth', en: 'Alioth', unverified: ['pt-PT'] },
  67301: { 'pt-PT': 'Alkaid', es: 'Alcaid', en: 'Alkaid' },
  9640: { 'pt-PT': 'Almach', es: 'Almach', en: 'Almach', unverified: ['es'] },
  26311: { 'pt-PT': 'Alnilam', es: 'Alnilam', en: 'Alnilam' },
  26727: { 'pt-PT': 'Alnitak', es: 'Alnitak', en: 'Alnitak' },
  46390: { 'pt-PT': 'Alphard', es: 'Alfard', en: 'Alphard', unverified: ['pt-PT'] },
  76267: { 'pt-PT': 'Alphecca', es: 'Alfeca', en: 'Alphecca', unverified: ['pt-PT'] },
  677: { 'pt-PT': 'Alpheratz', es: 'Alferatz', en: 'Alpheratz', unverified: ['pt-PT'] },
  97649: { 'pt-PT': 'Altair', es: 'Altair', en: 'Altair' },
  69673: { 'pt-PT': 'Arcturo', es: 'Arturo', en: 'Arcturus' },
  25336: { 'pt-PT': 'Bellatrix', es: 'Belátrix', en: 'Bellatrix' },
  27989: { 'pt-PT': 'Betelgeuse', es: 'Betelgeuse', en: 'Betelgeuse' },
  24608: { 'pt-PT': 'Capela', es: 'Capela', en: 'Capella' },
  36850: { 'pt-PT': 'Castor', es: 'Cástor', en: 'Castor' },
  102098: { 'pt-PT': 'Deneb', es: 'Deneb', en: 'Deneb' },
  3419: { 'pt-PT': 'Diphda', es: 'Difda', en: 'Diphda', unverified: ['pt-PT'] },
  54061: { 'pt-PT': 'Dubhe', es: 'Dubhe', en: 'Dubhe', unverified: ['pt-PT'] },
  25428: { 'pt-PT': 'Elnath', es: 'Elnath', en: 'Elnath', unverified: ['pt-PT'] },
  9884: { 'pt-PT': 'Hamal', es: 'Hamal', en: 'Hamal', unverified: ['pt-PT'] },
  72607: { 'pt-PT': 'Kochab', es: 'Kocab', en: 'Kochab', unverified: ['pt-PT'] },
  113963: { 'pt-PT': 'Markab', es: 'Markab', en: 'Markab', unverified: ['pt-PT'] },
  28360: { 'pt-PT': 'Menkalinan', es: 'Menkalinan', en: 'Menkalinan' },
  5447: { 'pt-PT': 'Mirach', es: 'Mirach', en: 'Mirach', unverified: ['pt-PT'] },
  15863: { 'pt-PT': 'Mirfak', es: 'Mirfak', en: 'Mirfak', unverified: ['pt-PT'] },
  30324: { 'pt-PT': 'Mirzam', es: 'Mirzam', en: 'Mirzam' },
  11767: { 'pt-PT': 'Polar', es: 'Polar', en: 'Polaris' },
  37826: { 'pt-PT': 'Pollux', es: 'Pólux', en: 'Pollux' },
  37279: { 'pt-PT': 'Procyon', es: 'Proción', en: 'Procyon' },
  86032: { 'pt-PT': 'Rasalhague', es: 'Rasalhague', en: 'Rasalhague', unverified: ['es'] },
  49669: { 'pt-PT': 'Régulo', es: 'Régulo', en: 'Regulus' },
  24436: { 'pt-PT': 'Rigel', es: 'Rígel', en: 'Rigel' },
  27366: { 'pt-PT': 'Saiph', es: 'Saiph', en: 'Saiph' },
  3179: { 'pt-PT': 'Schedar', es: 'Schedar', en: 'Schedar', unverified: ['pt-PT'] },
  32349: { 'pt-PT': 'Sirius', es: 'Sirio', en: 'Sirius' },
  65474: { 'pt-PT': 'Espiga', es: 'Espiga', en: 'Spica' },
  91262: { 'pt-PT': 'Vega', es: 'Vega', en: 'Vega' },
  57632: { 'pt-PT': 'Denébola', es: 'Denébola', en: 'Denebola' },
};

/** Zodiac signs, from Aries. */
export const SIGN_NAMES: readonly Name[] = [
  { 'pt-PT': 'Carneiro', es: 'Aries', en: 'Aries' },
  { 'pt-PT': 'Touro', es: 'Tauro', en: 'Taurus', unverified: ['es'] },
  { 'pt-PT': 'Gémeos', es: 'Géminis', en: 'Gemini', unverified: ['pt-PT', 'es'] },
  { 'pt-PT': 'Caranguejo', es: 'Cáncer', en: 'Cancer' },
  { 'pt-PT': 'Leão', es: 'Leo', en: 'Leo' },
  { 'pt-PT': 'Virgem', es: 'Virgo', en: 'Virgo' },
  { 'pt-PT': 'Balança', es: 'Libra', en: 'Libra' },
  { 'pt-PT': 'Escorpião', es: 'Escorpio', en: 'Scorpio' },
  { 'pt-PT': 'Sagitário', es: 'Sagitario', en: 'Sagittarius' },
  { 'pt-PT': 'Capricórnio', es: 'Capricornio', en: 'Capricorn' },
  { 'pt-PT': 'Aquário', es: 'Acuario', en: 'Aquarius' },
  { 'pt-PT': 'Peixes', es: 'Piscis', en: 'Pisces' },
];

/** Month abbreviations from January, from Unicode CLDR 48, without full stops. */
export const MONTH_NAMES: readonly Name[] = [
  { 'pt-PT': 'jan', es: 'ene', en: 'Jan' },
  { 'pt-PT': 'fev', es: 'feb', en: 'Feb' },
  { 'pt-PT': 'mar', es: 'mar', en: 'Mar' },
  { 'pt-PT': 'abr', es: 'abr', en: 'Apr' },
  { 'pt-PT': 'mai', es: 'may', en: 'May' },
  { 'pt-PT': 'jun', es: 'jun', en: 'Jun' },
  { 'pt-PT': 'jul', es: 'jul', en: 'Jul' },
  { 'pt-PT': 'ago', es: 'ago', en: 'Aug' },
  { 'pt-PT': 'set', es: 'sept', en: 'Sept' },
  { 'pt-PT': 'out', es: 'oct', en: 'Oct' },
  { 'pt-PT': 'nov', es: 'nov', en: 'Nov' },
  { 'pt-PT': 'dez', es: 'dic', en: 'Dec' },
];

/** Circles of the plate and parts of the instrument. */
export const PART_NAMES = {
  tropicOfCancer: {
    'pt-PT': 'Trópico de Câncer',
    es: 'Trópico de Cáncer',
    en: 'Tropic of Cancer',
    unverified: ['pt-PT', 'es'],
  },
  equator: { 'pt-PT': 'Equador', es: 'Ecuador', en: 'Equator', unverified: ['pt-PT'] },
  tropicOfCapricorn: {
    'pt-PT': 'Trópico de Capricórnio',
    es: 'Trópico de Capricornio',
    en: 'Tropic of Capricorn',
    unverified: ['pt-PT'],
  },
  twilight: {
    'pt-PT': 'Crepúsculo astronómico',
    es: 'Crepúsculo astronómico',
    en: 'Astronomical twilight',
    unverified: ['pt-PT', 'es', 'en'],
  },
  rete: { 'pt-PT': 'Aranha', es: 'Araña', en: 'Rete', unverified: ['pt-PT'] },
  rule: { 'pt-PT': 'Régua', es: 'Regla', en: 'Rule', unverified: ['pt-PT', 'es'] },
  alidade: { 'pt-PT': 'Alidade', es: 'Alidada', en: 'Alidade' },
  shadowSquare: {
    'pt-PT': 'Quadrado das sombras',
    es: 'Cuadrado de sombras',
    en: 'Shadow square',
    unverified: ['pt-PT', 'es'],
  },
} as const satisfies Record<string, Name>;
