// European Portuguese texts of the PDF pages, as reviewed in docs/validation-parts.md. The
// municipality name is the only input. A title names it in brackets, so that no preposition has to
// agree with it. Like names.ts, this is data: the geometry code takes texts as input.
//
// `\u00a0` is a non-breaking space: it keeps a number on the same line as its unit.

export const SUN_WARNING =
  'Nunca olhe para o Sol através das miras. Use só a sombra ou a luz projetada.';

export const AUTHOR_NAME = 'Laura Acuña';
export const AUTHOR_URL = 'https://github.com/Lauriacunia';

/** At the foot of every page (docs/plan.md, "Notice, credits and author line"). */
export const AUTHOR_LINE = `Site construído com fins educativos e sem fins lucrativos por ${AUTHOR_NAME} · ${AUTHOR_URL}`;

/** The properties of the PDF file. */
export const pdfDetails = (place: string) => ({
  title: `Astrolábio (${place})`,
  author: AUTHOR_NAME,
  subject: `Astrolábio para imprimir e montar, concelho: ${place}`,
  language: 'pt-PT',
});

/** The names printed on the two sighting vanes. */
export const VANE_NAMES = { pinhole: 'Orifício', target: 'Alvo' };

/** Title, notes and author line of the five pages. */
export function pageTexts(place: string) {
  const title = (part: string): string => `Astrolábio (${place}): ${part}`;
  const author = { text: AUTHOR_LINE, url: AUTHOR_URL };
  return {
    front: {
      author,
      title: title('frente'),
      notes:
        'Imprima em tamanho real (100\u00a0%) e sem margens, e confirme que a escala de 100\u00a0mm está certa. Recorte apenas pelo contorno exterior e pelo furo de suspensão.',
    },
    back: {
      author,
      title: title('verso'),
      notes:
        'Imprima em tamanho real (100\u00a0%) e sem margens. Cole costas com costas com a frente, com um cartão rígido no meio e os furos de suspensão alinhados.',
    },
    rete: {
      author,
      title: title('aranha em película'),
      notes:
        'Imprima em tamanho real (100\u00a0%) e sem margens, em película transparente própria para a sua impressora. Recorte pelo círculo exterior.',
    },
    paperRete: {
      author,
      title: title('aranha de cartolina'),
      notes:
        'Imprima em tamanho real (100\u00a0%) e sem margens, em cartolina. Recorte primeiro as aberturas marcadas com × e, no fim, o círculo exterior.',
    },
    parts: {
      author,
      title: title('régua, alidade e pínulas (miras)'),
      notes: `Recorte só pelas linhas grossas, incluindo os dois losangos, e dobre pelas tracejadas. Os retângulos finos da alidade são para colar, não para cortar. Faça furos de 1\u00a0mm nos dois círculos da tira «${VANE_NAMES.pinhole}». ${SUN_WARNING}`,
    },
  };
}
