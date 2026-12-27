// European Portuguese texts of the cover, the assembly instructions and the time table, as written
// in docs/assembly-instructions.md. `**` turns bold on and off, and `{fig:1}` is where the
// reference to figure 1 goes. Like page-text.ts, this is data.
//
// `\u00a0` is a non-breaking space: it keeps a number on the same line as its unit.

import { SUN_WARNING } from './page-text';

export const coverText = ({
  place,
  latitude,
  stars,
  openings,
}: {
  place: string;
  latitude: string;
  stars: number;
  openings: number;
}) => ({
  title: `Astrolábio (${place})`,
  latitude: `Latitude ${latitude}`,
  intro:
    'Um astrolábio planisférico é um mapa do céu que roda. Com ele pode medir a altura dos astros e saber as horas pelo Sol ou pelas estrelas.',
  settingsHeading: 'ANTES DE IMPRIMIR',
  settings: [
    'Papel: **A4**, só de um lado (sem frente e verso)',
    'Escala: **100\u00a0%** (tamanho real)',
    'Margens: **nenhumas**',
    '**Nunca** escolha «ajustar à página»',
  ],
  test: '**Faça um teste:** imprima só a página\u00a02 em papel normal e meça a escala desenhada em baixo, de 0 a 100. Tem de medir **100\u00a0mm**. Se não medir, corrija as definições e repita. Depois, confirme a escala em todas as páginas com peças.',
  pages: [
    ['Página', 'O que é', 'Imprima em'],
    ['2 e 3', 'Frente e verso', 'Papel normal'],
    ['4 **ou** 5', 'Aranha: o mapa das estrelas', 'Película (4) ou cartolina (5)'],
    ['6', 'Régua, alidade e miras', 'Cartolina'],
    ['7 e 8', 'Instruções de montagem', 'Papel normal'],
    ['9', 'Tabela das horas e primeiros passos', 'Papel normal'],
  ],
  retesHeading: 'Escolha uma aranha: só precisa de uma',
  retes: [
    ['', 'A: película (página\u00a04)', 'B: cartolina (página\u00a05)'],
    [
      'Precisa de',
      'Película própria para a sua impressora, ou uma loja de cópias',
      'Cartolina e x-ato',
    ],
    [
      'Estrelas',
      'Muitas, com as linhas das constelações',
      `${stars} estrelas brilhantes, quase todas na ponta de um bico`,
    ],
    ['Trabalho', 'Recortar um círculo', `Recortar ${openings} aberturas`],
    ['Dificuldade', 'Fácil', 'Média, com ajuda de um adulto'],
  ],
  materialsHeading: 'Materiais',
  materials: [
    '5 folhas de papel normal (80 a 120\u00a0g/m²): 2 para as peças e 3 para as instruções e a tabela',
    'Cartolina de 200 a 300\u00a0g/m²: 1 folha, ou 2 com a aranha\u00a0B. Veja o máximo que a sua impressora aceita',
    '1 folha de película transparente, só para a aranha\u00a0A',
    'Cartão rígido de 1,5 a 2\u00a0mm, com pelo menos 20 × 23\u00a0cm',
    '1 atache (prego de latão com duas pernas que se abrem), com pernas de 20 a 30\u00a0mm',
    '2 anilhas com 20\u00a0mm de diâmetro, no máximo, e um furo mais pequeno do que a cabeça do atache',
    'Cola em stick, fita-cola transparente e 50\u00a0cm de fio',
  ],
  tools:
    '**Ferramentas:** tesoura, x-ato, régua de metal, base de corte, agulha grossa e dois alfinetes. Para testar: um peso pequeno, como uma porca.',
  difficulty: '**Dificuldade:** média. Cortar o cartão com o x-ato é trabalho para um adulto.',
});

/** The warning beside the sights and the time table (the one of the parts is in page-text.ts). */
export const SHADOW_WARNING =
  'Sol: nunca olhe para o Sol através das miras. Use só a sombra ou a luz projetada.';

/** The title of the two pages of instructions, after the pattern of the pages with parts. */
export const instructionsTitle = (place: string): string =>
  `Astrolábio (${place}): instruções de montagem`;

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
    heading: 'Imprimir e verificar',
    paragraphs: [
      {
        text: 'Imprima as peças a 100\u00a0%, sem margens. Meça a escala de cada página: 100\u00a0mm.{fig:1}',
        figure: 1,
      },
    ],
  },
  {
    heading: 'Colar o verso',
    paragraphs: [
      'Recorte o verso (página\u00a03) com uma folga de 5\u00a0mm à volta da linha. Cole-o no cartão rígido, com o desenho para fora. Use cola em stick, porque a cola líquida estica o papel. Deixe secar debaixo de um livro.',
    ],
  },
  {
    heading: 'Alinhar a frente',
    afterHeading: '{fig:2}',
    paragraphs: [
      'Do lado do verso, espete um alfinete, bem direito, na cruz do centro e outro na cruz do furo de suspensão. Têm de atravessar o cartão. Retire-os.',
      {
        text: 'Recorte a frente (página\u00a02) também com folga e fure-a nos mesmos dois pontos. Passe cola nas costas da folha. Enfie os alfinetes na frente, com as cabeças do lado do desenho, e depois nos dois furos do cartão, do lado sem papel. O suporte, que é a parte com o furo, fica para cima nas duas faces. Encoste a folha ao cartão, retire os alfinetes e alise-a. Deixe secar. Na figura, o verso está separado do cartão só para se ver a ordem.',
        figure: 2,
      },
    ],
  },
  {
    heading: 'Recortar o corpo',
    paragraphs: [
      '**Atenção: esta parte é para um adulto.** Corte sobre a base, com várias passagens leves e os dedos longe da lâmina. Siga o contorno grosso do lado do verso, incluindo o suporte. O arco fino por baixo do suporte não se corta.',
      'Cole fita-cola sobre o furo de suspensão, dos dois lados. Depois, alargue-o até 5\u00a0mm com a ponta do x-ato, sempre a partir do centro.',
    ],
  },
  {
    heading: 'Fazer a aranha: só uma',
    paragraphs: [
      {
        text: '**A, película:** recorte pelo círculo exterior. O lado certo é aquele em que se leem os nomes.{fig:3}',
        figure: 3,
      },
      {
        text: `**B, cartolina:** com o x-ato e a ajuda de um adulto, recorte primeiro as ${openings} aberturas marcadas com ×, e só no fim o círculo exterior. Nos bicos, corte da ponta para a base. A ponta de cada bico é a estrela: não a arredonde. Pólux é o fundo de um entalhe, e Régulo é um ponto impresso.{fig:4}`,
        figure: 4,
      },
    ],
  },
  {
    heading: 'Régua e alidade',
    paragraphs: [
      'Recorte a régua. Recorte a alidade com folga, cole-a noutro pedaço de cartolina, com o desenho para fora, e só depois a recorte pela linha. As leituras fazem-se na borda reta que passa pelo centro: corte-a com o x-ato e a régua de metal. Os retângulos finos da alidade não se cortam.',
    ],
  },
  {
    heading: 'Miras',
    afterHeading: '{fig:5}',
    paragraphs: [
      'Recorte as duas tiras, mas ainda não os losangos. Marque as dobras com uma ponta sem tinta. Dobre cada tira ao meio, com o desenho para fora. O losango fica um triângulo na dobra: corte-o com a tesoura, para fazer um entalhe.',
      'Abra a tira e ponha cola só entre as duas dobras de fora, nas costas do desenho. Volte a fechá-la: a parte colada é a parede da mira. As pontas ficam sem cola. Dobre-as para fora, como dois pés.',
      'Na tira «Orifício», atravesse as duas camadas com a agulha, no círculo: o furo deve ter 1\u00a0mm. Não fure a tira «Alvo».',
      {
        text: 'Cole os pés nos retângulos da alidade, uma mira em cada ponta. A parede fica de pé, sobre a linha entre os dois retângulos. O nome da tira fica à vista.',
        figure: 5,
      },
    ],
    warning: SUN_WARNING,
  },
  {
    heading: 'Juntar tudo',
    afterHeading: '{fig:6}',
    paragraphs: [
      'Com a agulha, fure o centro da régua, da aranha, do corpo e da alidade. Alargue os furos aos poucos, sempre à volta do centro, até as pernas do atache passarem justas.',
      'Com a frente virada para si, enfie no atache, por esta ordem: anilha, régua, aranha, corpo, alidade, anilha. A régua e a aranha ficam com o desenho para si. A alidade fica no verso, com as miras para fora.',
      {
        text: 'Abra as pernas ao longo da alidade, uma para cada lado, bem espalmadas. A régua, a aranha e a alidade têm de rodar com um dedo, mas não sozinhas. Só o corpo fica fixo. Se prender, afaste um pouco as pernas do cartão. Para usar a frente em cima da mesa, apoie o corpo em dois livros, para não esmagar as miras.',
        figure: 6,
      },
    ],
  },
  {
    heading: 'Pôr o fio',
    paragraphs: [
      'Passe 25\u00a0cm de fio pelo furo de suspensão e dê um nó, para fazer uma argola com cerca de 10\u00a0cm. Segure sempre pelo fio, não pelo suporte.',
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
    '**Fica direito?** Pendure-o. No mesmo furo, prenda outro fio com um peso pequeno. Esse fio deve passar pelo centro e pelo traço comprido da borda de baixo. Se passar para lá do primeiro traço curto, esse lado pesa mais: cole um pedacinho de cartão do outro lado.',
    '**Roda bem?** Dê uma volta completa à aranha. A borda dela deve seguir sempre o círculo interior do anel das horas.',
    '**A régua está centrada?** Ponha uma ponta da borda reta nas 12. A outra tem de marcar 0. Ponha a borda sobre a estrela Arcturo: a escala da régua marca cerca de 19.',
    '**A alidade está centrada?** Com uma ponta da borda no 0 do verso, a outra também marca 0.',
    '**O teste do dia mais longo.**{fig:7} No verso, 21 de junho fica no início de Caranguejo. Na aranha, procure a linha entre Gémeos e Caranguejo e o ponto onde ela toca a borda graduada do círculo do zodíaco.',
  ],
  longestDay: [
    `Rode a aranha até esse ponto ficar na linha vertical, entre o centro e o S. A altura lida nas curvas é cerca de **${altitude}°**.`,
    `Rode-a até o ponto tocar a linha grossa do horizonte, do lado E. Ponha a borda da régua sobre ele: a ponta desse lado marca cerca das **${sunrise}**. Do lado O, marca cerca das **${sunset}**.`,
  ],
  tolerance:
    'São horas solares, não do relógio. Uma diferença até 1° ou 5 minutos é boa. Se for maior, veja se os furos estão no centro.',
  warning:
    '**Sol: nunca olhe para o Sol através das miras nem ao longo da alidade. Use só a sombra ou a luz projetada.**',
});

/** The words inside the figures (section 5). */
export const FIGURE_LABELS = {
  caption: (number: number): string => `Fig.\u00a0${number}`,
  ruler: { right: '100\u00a0mm: certo', wrong: 'Menos de 100\u00a0mm: errado' },
  layers: { front: 'frente', board: 'cartão rígido', back: 'verso', pin: 'alfinete' },
  film: 'Corte aqui',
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
  heading: `Da hora solar à hora do relógio (${place})`,
  intro:
    'O astrolábio dá a hora solar. Para saber a hora do relógio, some o valor da tabela, em horas e minutos. Use a data mais próxima. A hora de verão já está incluída.',
  clockChange:
    '**De 24 a 31 de março e de 24 a 31 de outubro**, use sempre a coluna\u00a026. A hora muda no último domingo do mês: antes desse dia vale o primeiro valor, a partir desse dia vale o segundo.',
  example: `**Exemplo (${place}):** a 11 de agosto, o astrolábio marca 15:20. A tabela diz ${example.correction}. 15:20 + ${example.correction} = **${example.clock}** no relógio.`,
  accuracy:
    'A tabela acerta a menos de 3 minutos. A leitura no astrolábio é menos exata: conte com 15 a 30 minutos de diferença nas primeiras vezes.',
  stepsHeading: 'Primeiros passos: as horas por uma estrela',
  steps: [
    'De noite, segure o astrolábio pelo fio. Rode a alidade até ver uma estrela da aranha alinhada com os dois entalhes das miras.{fig:8} Leia a altura no verso, na ponta de cima da borda da alidade, e anote-a.',
    'Ainda no verso, ponha a borda da alidade na data de hoje. Leia o signo e o grau: é o lugar do Sol.',
    'Na frente, rode a aranha até a estrela ficar na curva dessa altura: do lado E se está a subir, do lado O se está a descer.',
    'Sem mexer a aranha, ponha a borda da régua no lugar do Sol, no círculo do zodíaco. Essa ponta da régua marca a hora solar no anel.',
    'Some o valor da tabela. Se passar das 24:00, tire 24 horas. Já tem a hora do relógio.',
  ],
  later: 'Em breve haverá um guia mais completo, com o Sol e outras experiências.',
  missingHeading: 'Faltam estrelas?',
  missing:
    'Antares e Fomalhaut veem-se de Portugal, mas não estão na aranha. Ficam mais a sul do que o Trópico de Capricórnio, que é o limite deste astrolábio.',
});
