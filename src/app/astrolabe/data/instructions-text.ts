// European Portuguese texts of the cover, the page with the index, the assembly instructions and the time table, as written
// in docs/assembly-instructions.md. `**` turns bold on and off, and `{fig:1}` is where the
// reference to figure 1 goes. Like page-text.ts, this is data.
//
// `\u00a0` is a non-breaking space: it keeps a number on the same line as its unit.

import { pageNumber, printerPage, type PageName } from '../page-order';
import { CARD_RETE_SUN_LIMIT, SUN_WARNING } from './page-text';

/** The words of the front cover. */
export const coverText = ({ place, latitude }: { place: string; latitude: string }) => ({
  title: 'Astrolábio',
  place,
  latitude,
  /** The parts are printed at full size. */
  scale: '1:1 · A4',
  tagline: ['Para imprimir, montar', 'e explorar o céu.'],
});

/** A row of the index: the pages it is about, how two of them are joined, and what they are. */
interface IndexEntry {
  pages: readonly PageName[];
  /** Between the two page numbers, as printed and as typed in a print dialog. */
  join?: readonly [string, string];
  title: string;
  what: string;
  paper: string;
}

const INDEX: readonly IndexEntry[] = [
  {
    pages: ['overview'],
    title: 'Antes de imprimir',
    what: 'Definições, aranhas e materiais',
    paper: 'Papel normal',
  },
  {
    pages: ['front', 'back'],
    join: ['–', ' e '],
    title: 'Frente e verso',
    what: 'O corpo do astrolábio',
    paper: 'Papel normal',
  },
  {
    pages: ['filmRete', 'paperRete'],
    join: [' / ', ' ou '],
    title: 'Aranha',
    what: 'O mapa das estrelas: escolhe uma',
    paper: 'Película / cartolina',
  },
  {
    pages: ['parts'],
    title: 'Régua, alidade e miras',
    what: 'Para medir e ler as horas',
    paper: 'Cartolina',
  },
  {
    pages: ['assembly1', 'assembly2'],
    join: ['–', ' e '],
    title: 'Instruções de montagem',
    what: 'Nove passos com desenhos',
    paper: 'Papel normal',
  },
  {
    pages: ['timeTable'],
    title: 'Tabela das horas',
    what: 'E os primeiros passos',
    paper: 'Papel normal',
  },
];

export const overviewText = ({
  place,
  stars,
  openings,
}: {
  place: string;
  stars: number;
  openings: number;
}) => ({
  title: `Astrolábio (${place})`,
  vertical: 'Índice',
  intro:
    'Vais construir um astrolábio planisférico: um mapa do céu que roda. Com ele, podes medir a altura dos astros e saber as horas pelo Sol ou pelas estrelas. Vamos a isso!',
  settingsHeading: 'ANTES DE IMPRIMIR',
  settings: [
    { value: 'A4', name: 'papel', note: 'só de um lado (sem frente e verso)' },
    { value: '100\u00a0%', name: 'escala (tamanho real)', note: '**nunca** «ajustar à página»' },
    { value: '0', name: 'margens', note: 'escolhe **«nenhumas»**' },
  ],
  test: `**Faz um teste:** imprime só a página\u00a0${pageNumber('front')} (na impressora, escreve\u00a0${printerPage('front')}) em papel normal e mede a escala desenhada em baixo, de 0 a 100. Tem de medir **100\u00a0mm**. Se não medir, corrige as definições e repete. Depois, confirma a escala em todas as páginas com peças.`,
  columns: { paper: 'IMPRIME EM', printer: 'NA IMPRESSORA' },
  index: INDEX.map(({ pages, join = ['', ''], title, what, paper }) => ({
    pages: pages.map(pageNumber).join(join[0]),
    title,
    what,
    paper,
    printer: pages.map(printerPage).join(join[1]),
  })),
  indexNote:
    'A capa não tem número, mas a impressora conta-a. Para imprimires só algumas páginas, usa os números da última coluna.',
  retesHeading: 'ESCOLHE UMA ARANHA: SÓ PRECISAS DE UMA',
  retes: [
    {
      name: 'A · Película',
      page: `página\u00a0${pageNumber('filmRete')}`,
      stars: 'Muitas estrelas, com as linhas das constelações',
      needs: 'Precisas de película própria para a tua impressora, ou uma loja de cópias',
      work: 'Recortar um círculo · Fácil',
    },
    {
      name: 'B · Cartolina',
      page: `página\u00a0${pageNumber('paperRete')}`,
      stars: `${stars} estrelas brilhantes, quase todas na ponta de um bico`,
      needs: 'Precisas de cartolina e x-ato',
      work: `Recortar ${openings} aberturas · Média, com ajuda de um adulto`,
      limit: CARD_RETE_SUN_LIMIT,
    },
  ],
  materialsHeading: 'MATERIAIS',
  materials: [
    {
      count: '6',
      what: 'folhas de papel normal (80 a 120\u00a0g/m²): 2 para as peças e 4 para os textos (mais 1, se quiseres a capa)',
    },
    {
      count: '2',
      what: 'folhas de cartolina de 200 a 300\u00a0g/m², no máximo: 1, ou 2 com a aranha\u00a0B. Vê o máximo que a tua impressora aceita',
    },
    { count: '1', what: 'folha de película transparente, só para a aranha\u00a0A' },
    { count: '1', what: 'cartão rígido de 1,5 a 2\u00a0mm, com pelo menos 20 × 23\u00a0cm' },
    {
      count: '1',
      what: 'atache (prego de latão com duas pernas que se abrem), com pernas de 20 a 30\u00a0mm',
    },
    {
      count: '2',
      what: 'anilhas com 20\u00a0mm de diâmetro, no máximo, e um furo mais pequeno do que a cabeça do atache',
    },
  ],
  also: 'E ainda: cola em stick, fita-cola transparente e 50\u00a0cm de fio.',
  tools:
    '**Ferramentas:** tesoura, x-ato, régua de metal, base de corte, agulha grossa e dois alfinetes. Para testar: um peso pequeno, como uma porca.',
  difficulty: '**Dificuldade:** média. Cortar o cartão com o x-ato é trabalho para um adulto.',
});

/** The warning beside the sights and the time table (the one of the parts is in page-text.ts). */
export const SHADOW_WARNING =
  'Sol: nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.';

/** The words around the steps. */
export const assemblyText = (place: string) => ({
  title: 'Montagem',
  place: `Astrolábio · ${place}`,
  steps: (first: number, last: number): string => `Passos ${first} a ${last}`,
  next: `Continua na página\u00a0${pageNumber('assembly2')}`,
});

export interface Step {
  heading: string;
  /** Text on the line of the heading, after it. */
  afterHeading?: string;
  /** A paragraph may have a figure after it. */
  paragraphs: readonly (string | { text: string; figure: number })[];
  /** A warning in a thick frame, after the text. */
  warning?: string;
}

export const assemblySteps = (openings: number): readonly Step[] => [
  {
    heading: 'Imprime e confirma os 100\u00a0mm',
    paragraphs: [
      {
        text: 'Imprime as peças a 100\u00a0%, sem margens. Mede a escala de cada página: 100\u00a0mm.{fig:1}',
        figure: 1,
      },
    ],
  },
  {
    heading: 'Cola o verso',
    paragraphs: [
      'Recorta o verso (página\u00a03) com uma folga de 5\u00a0mm à volta da linha. Cola-o no cartão rígido, com o desenho para fora. Usa cola em stick, porque a cola líquida estica o papel. Deixa secar debaixo de um livro.',
    ],
  },
  {
    heading: 'Alinha e cola a frente',
    afterHeading: '{fig:2}',
    paragraphs: [
      '**Pousa o cartão sobre cartão canelado, nunca na mão.** Do lado do verso, espeta um alfinete, bem direito, na cruz do centro e outro na cruz do furo de suspensão. Têm de atravessar o cartão. Retira-os.',
      {
        text: 'Recorta a frente (página\u00a02) também com folga e fura-a nos mesmos dois pontos. Passa cola nas costas da folha. Enfia os alfinetes na frente, com as cabeças do lado do desenho, e depois nos dois furos do cartão, do lado sem papel. O suporte, que é a parte com o furo, fica para cima nas duas faces. Encosta a folha ao cartão, retira os alfinetes e alisa-a. Deixa secar. Na figura, o verso está separado do cartão só para se ver a ordem.',
        figure: 2,
      },
    ],
  },
  {
    heading: 'Recorta o corpo',
    paragraphs: [
      'O corpo é a frente, o cartão e o verso, já colados. **Atenção: esta parte é para um adulto.** Corta sobre a base, com várias passagens leves e os dedos longe da lâmina. Segue o contorno grosso do lado do verso, incluindo o suporte. O arco fino por baixo do suporte não se corta.',
      'Cola fita-cola sobre o furo de suspensão, dos dois lados. Depois, alarga-o até 5\u00a0mm com a ponta do x-ato, sempre a partir do centro.',
    ],
  },
  {
    heading: 'Faz a aranha: só uma',
    paragraphs: [
      {
        text: '**A, película:** recorta pelo círculo exterior. O lado certo é aquele em que se leem os nomes.{fig:3}',
        figure: 3,
      },
      {
        text: `**B, cartolina:** com o x-ato e a ajuda de um adulto, recorta primeiro as ${openings} aberturas marcadas com ×, e só no fim o círculo exterior. Nos bicos, corta da ponta para a base. A ponta de cada bico é a estrela: não a arredondes. Pólux é o fundo de um entalhe, e Régulo é um ponto impresso.{fig:4}`,
        figure: 4,
      },
    ],
  },
  {
    heading: 'Recorta a régua e a alidade',
    paragraphs: [
      `Recorta a régua. Recorta a alidade com folga e cola-a noutro pedaço de cartolina (serve a parte vazia da página\u00a0${pageNumber('parts')}), com o desenho para fora. Só depois de colada é que a recortas pela linha. As leituras fazem-se na borda reta que passa pelo centro: corta-a com o x-ato e a régua de metal, com a ajuda de um adulto. Os retângulos finos da alidade não se cortam.`,
    ],
  },
  {
    heading: 'Faz as miras',
    afterHeading: '{fig:5}',
    paragraphs: [
      'Recorta as duas tiras, mas ainda não os losangos. Vinca as dobras com uma esferográfica sem tinta. Dobra cada tira ao meio, com o desenho para fora. Na dobra, o losango passa a ser um triângulo: corta-o com a tesoura, para fazer um entalhe.',
      'Abre a tira e põe cola só entre as duas dobras de fora, nas costas do desenho. Volta a fechá-la: a parte colada é a parede da mira. As pontas ficam sem cola. Dobra-as para fora, como dois pés.',
      'Na tira «Orifício», atravessa as duas camadas com a agulha, no círculo: o furo deve ter 1\u00a0mm. Não fures a tira «Alvo».',
      {
        text: 'Cola os pés nos retângulos da alidade, uma mira em cada ponta. A parede fica de pé, sobre a linha entre os dois retângulos. O nome da tira fica à vista.',
        figure: 5,
      },
    ],
    warning: SUN_WARNING,
  },
  {
    heading: 'Junta tudo',
    afterHeading: '{fig:6}',
    paragraphs: [
      'Com a agulha, fura o centro da régua, da aranha, do corpo e da alidade. Alarga os furos aos poucos, sempre à volta do centro, até as pernas do atache passarem justas. **No corpo, usa a ponta do x-ato, com a ajuda de um adulto.**',
      'Com a frente virada para ti, enfia no atache, por esta ordem: anilha, régua, aranha, corpo, alidade, anilha. A régua e a aranha ficam com o desenho para ti. A alidade fica no verso, com as miras para fora.',
      {
        text: 'Abre as pernas ao longo da alidade, uma para cada lado, bem espalmadas. A régua, a aranha e a alidade têm de rodar com um dedo, mas não sozinhas. Só o corpo fica fixo. Se prender, levanta um pouco as pernas do atache. Para usar a frente em cima da mesa, apoia o corpo em dois livros, para não esmagar as miras.',
        figure: 6,
      },
    ],
  },
  {
    heading: 'Põe o fio',
    paragraphs: [
      'Passa 25\u00a0cm de fio pelo furo de suspensão e dá um nó, para fazer uma argola com cerca de 10\u00a0cm. Segura sempre pelo fio, não pelo suporte.',
    ],
  },
];

export const checksText = ({
  altitude,
  sunrise,
  sunset,
}: {
  altitude: number;
  sunrise: string;
  sunset: string;
}) => ({
  heading: 'Está tudo certo?',
  checks: [
    '**Fica direito?** Pendura-o. No mesmo furo, prende outro fio com um peso pequeno. Esse fio deve passar pelo centro e pelo traço comprido da borda de baixo. Se passar para lá do primeiro traço curto, esse lado pesa mais: cola um pedacinho de cartão do outro lado.',
    '**Roda bem?** Dá uma volta completa à aranha. A borda dela deve seguir sempre o círculo interior do anel das horas.',
    '**A régua está centrada?** Põe uma ponta da borda reta nas 12. A outra tem de marcar 0. Põe a borda sobre a estrela Arcturo: a escala da régua marca cerca de 19.',
    '**A alidade está centrada?** Com uma ponta da borda no 0 do verso, a outra também marca 0.',
    '**O teste do dia mais longo.**{fig:7} No verso, 21 de junho fica no início de Caranguejo. Na aranha, procura a linha entre Gémeos e Caranguejo (os símbolos estão no verso) e o ponto onde ela toca a borda graduada do círculo do zodíaco.',
  ],
  longestDay: [
    `Roda a aranha até esse ponto ficar na linha vertical, entre o centro e o S. A altura lida nas curvas é cerca de **${altitude}°**.`,
    `Roda-a até o ponto tocar a linha grossa do horizonte, do lado E. Põe a borda da régua sobre ele: a ponta desse lado marca, mais ou menos, as **${sunrise}**. Do lado O, marca, mais ou menos, as **${sunset}**.`,
  ],
  tolerance:
    'São horas solares, não do relógio. Uma diferença até 1° ou 5 minutos é boa. Se for maior, vê se os furos estão no centro. Se tudo bate certo, parabéns: o teu astrolábio está pronto.',
  warning:
    '**Sol: nunca olhes para o Sol através das miras nem ao longo da alidade. Usa só a sombra ou a luz projetada.**',
});

/** The words inside the figures (section 5). */
export const FIGURE_LABELS = {
  caption: (number: number): string => `Fig.\u00a0${number}`,
  ruler: { right: '100\u00a0mm: certo', wrong: 'Não mede 100\u00a0mm: errado' },
  layers: { front: 'frente', board: 'cartão rígido', back: 'verso', pin: 'alfinete' },
  film: 'Corta aqui',
  paper: { tip: 'estrela = ponta', waste: 'sai', card: 'fica' },
  vane: { printOut: 'desenho para fora', foot: 'pé', hole: 'furo de 1\u00a0mm', glue: 'cola' },
  pin: {
    washer: 'anilha',
    rule: 'régua',
    rete: 'aranha',
    body: 'corpo',
    alidade: 'alidade',
    legs: 'pernas abertas',
    front: 'frente',
    back: 'verso',
  },
  longestDay: { south: 'S', east: 'E' },
  star: { thread: 'fio', notches: 'entalhes', altitude: 'altura' },
};

export type FigureLabels = typeof FIGURE_LABELS;

export const MONTHS = [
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

export const timeTableText = ({
  place,
  example,
}: {
  place: string;
  /** The cell of 11 August, and what the clock shows at 15:20 solar time. */
  example: { correction: string; clock: string };
}) => ({
  title: 'Horas',
  place: `Astrolábio · ${place}`,
  heading: `Da hora solar à hora do relógio (${place})`,
  intro:
    'O astrolábio dá a hora solar. Para saberes a hora do relógio, soma o valor da tabela, em horas e minutos. Usa a data mais próxima. A hora de verão já está incluída.',
  clockChange:
    '**De 24 a 31 de março e de 24 a 31 de outubro**, usa sempre a coluna\u00a026. A hora muda no último domingo do mês: antes desse dia vale o primeiro valor, a partir desse dia vale o segundo.',
  example: `**Exemplo (${place}):** a 11 de agosto, o astrolábio marca 15:20. A tabela diz ${example.correction}. 15:20 + ${example.correction} = **${example.clock}** no relógio.`,
  accuracy:
    'A tabela acerta a menos de 3 minutos. A leitura no astrolábio é menos exata: conta com 15 a 30 minutos de diferença nas primeiras vezes.',
  stepsHeading: 'Primeiros passos: as horas por uma estrela',
  steps: [
    'De noite, segura o astrolábio pelo fio. Roda a alidade até veres uma estrela da aranha **(não a Polar)** alinhada com os dois entalhes das miras.{fig:8} Lê a altura no verso, na ponta de cima da borda da alidade, e anota-a.',
    'Ainda no verso, põe a borda da alidade na data de hoje. Depois da meia-noite, usa a data em que a noite começou. Lê o signo e o grau: é o lugar do Sol.',
    'Na frente, roda a aranha até a estrela ficar na curva dessa altura: do lado E se está a subir, do lado O se está a descer.',
    'Sem mexeres na aranha, põe a borda da régua no lugar do Sol, no círculo do zodíaco. Essa ponta da régua marca a hora solar no anel.',
    'Soma o valor da tabela, com a mesma data. Se passar das 24:00, tira 24 horas. Já tens a hora do relógio.',
  ],
  later: 'No site, em «Aprende», há um guia passo a passo para as horas pelo Sol.',
  missingHeading: 'Faltam estrelas?',
  missing:
    'Antares e Fomalhaut veem-se de Portugal, mas não estão na aranha. Ficam mais a sul do que o Trópico de Capricórnio, que é o limite deste astrolábio.',
});
