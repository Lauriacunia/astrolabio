// European Portuguese texts of the PDF pages, as reviewed in docs/validation-parts.md. The
// municipality name is the only input. A title names it in brackets, so that no preposition has to
// agree with it. Like names.ts, this is data: the geometry code takes texts as input.
//
// `\u00a0` is a non-breaking space: it keeps a number on the same line as its unit.

export const SUN_WARNING =
  'Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.';

/** The card hides the plate at the Sun's place (docs/lessons-method.md, "The card rete in winter"). */
export const CARD_RETE_SUN_LIMIT =
  'De 17 de novembro a 25 de janeiro, não dá para ler as horas pelo Sol.';

export const AUTHOR_NAME = 'Laura Acuña';
export const AUTHOR_URL = 'https://github.com/Lauriacunia';

/** A piece of running text, which links to `url` if it has one. */
export interface TextRun {
  readonly text: string;
  readonly url?: string;
}

/** The notice, as worded in docs/plan.md. */
export const NOTICE: readonly TextRun[] = [
  {
    text: 'Projeto educativo e sem fins lucrativos. Este site foi construído com a ajuda de inteligência artificial (IA), por isso pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não uses este astrolábio para navegação nem para decisões de segurança. Nunca olhes diretamente para o Sol, nem através das miras.',
  },
];

const CAOP = 'https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted';
const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';

/** The data credits, as worded in docs/plan.md, with the links of docs/data/README.md. */
export const DATA_CREDITS: readonly TextRun[] = [
  { text: 'Fontes dos dados: municípios, Direção-Geral do Território (DGT), CAOP (' },
  { text: 'continente', url: `${CAOP}/caop2025_municipios/FeatureServer` },
  { text: ', ' },
  { text: 'Açores', url: `${CAOP}/Concelhos_RAA/FeatureServer` },
  { text: ', ' },
  { text: 'Madeira', url: `${CAOP}/Concelhos_Arquip%C3%A9lago_da_Madeira/FeatureServer` },
  { text: '), ' },
  { text: 'CC BY 4.0', url: CC_BY },
  { text: ', adaptado. Coordenadas das sedes de concelho: ' },
  { text: 'GeoNames', url: 'https://download.geonames.org/export/dump/PT.zip' },
  { text: ', ' },
  { text: 'CC BY 4.0', url: CC_BY },
  { text: ', adaptado, e ' },
  { text: 'Wikidata', url: 'https://www.wikidata.org/' },
  { text: ', ' },
  { text: 'CC0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  { text: '. Nomes das estrelas: ' },
  {
    text: 'IAU Working Group on Star Names',
    url: 'https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt',
  },
  { text: ', CC BY. Dados das estrelas: Hipparcos (ESA 1997; ' },
  { text: 'van Leeuwen 2007', url: 'https://ui.adsabs.harvard.edu/abs/2007A&A...474..653V' },
  { text: ') e Bright Star Catalogue, via ' },
  { text: 'VizieR', url: 'https://vizier.cfa.harvard.edu/viz-bin/VizieR' },
  { text: ', CDS, Estrasburgo.' },
];

/** At the foot of every page (docs/plan.md, "Notice, credits and author line"). */
export const AUTHOR_LINE = `Site construído com fins educativos e sem fins lucrativos por ${AUTHOR_NAME} · ${AUTHOR_URL}`;

/**
 * How titles name a municipality: with its district or island when another shares its name. The
 * plate keeps the name alone.
 */
export function titlePlace(
  { name, districtOrIsland }: { name: string; districtOrIsland: string },
  all: readonly { name: string }[],
): string {
  const shared = all.filter((other) => other.name === name).length > 1;
  return shared ? `${name}, ${districtOrIsland}` : name;
}

/** The properties of the PDF file. */
export const pdfDetails = (place: string) => ({
  title: `Astrolábio (${place})`,
  author: AUTHOR_NAME,
  subject: `Astrolábio para imprimir e montar, concelho: ${place}`,
  language: 'pt-PT',
});

/** The names printed on the two sighting vanes. */
export const VANE_NAMES = { pinhole: 'Orifício', target: 'Alvo' };

/** At the foot of every page. */
export const AUTHOR = { text: AUTHOR_LINE, url: AUTHOR_URL };

/** Labels, heading, notes and author line of the five pages with parts. */
export function pageTexts(name: string) {
  const author = AUTHOR;
  const place = `Astrolábio · ${name}`;
  const print = 'Imprime a 100\u00a0%, sem margens, e confirma os 100\u00a0mm.';
  return {
    front: {
      author,
      place,
      label: 'Frente',
      heading: 'Frente',
      notes: [
        print,
        'Recorta com 5\u00a0mm de folga e cola **só depois do verso**.',
        'O contorno exterior e o furo de suspensão só se cortam **no fim** (passos 3 e 4, página\u00a07).',
      ],
    },
    back: {
      author,
      place,
      label: 'Verso',
      heading: 'Verso',
      notes: [
        print,
        'Recorta com 5\u00a0mm de folga e cola no cartão rígido, antes da frente.',
        'O contorno só se corta no fim (passos 2 a 4, página\u00a07).',
      ],
    },
    rete: {
      author,
      place,
      label: 'Aranha em película',
      heading: 'Aranha A',
      notes: [
        print,
        'Usa película transparente própria para a tua impressora.',
        'Recorta pelo círculo exterior.',
      ],
    },
    paperRete: {
      author,
      place,
      label: 'Aranha de cartolina',
      heading: 'Aranha B',
      notes: [
        'Imprime a 100\u00a0%, sem margens, em cartolina, e confirma os 100\u00a0mm.',
        'Recorta primeiro as aberturas marcadas com ×.',
        'No fim, recorta o círculo exterior.',
      ],
    },
    parts: {
      author,
      place,
      label: 'Régua, alidade e pínulas (miras)',
      heading: 'Peças',
      notes: [
        'Recorta pelas linhas grossas e dobra pelas tracejadas, pela ordem dos passos 6 e 7.',
        'Cola a alidade noutra cartolina antes de a recortares. Os retângulos finos da alidade são para colar, não para cortar.',
        'Corta os dois losangos só depois de dobrares as tiras.',
      ],
      warning: SUN_WARNING,
    },
  };
}
