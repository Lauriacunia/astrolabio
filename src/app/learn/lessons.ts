// The steps of the lessons on the virtual astrolabe: what each says, what it sets and lights up on
// the drawing, and its practice question. The texts follow docs/lessons-method.md.

import { DEGREE, toDegrees } from '../astrolabe/constants';
import { SIGN_NAMES } from '../astrolabe/data/names';
import type { Municipality } from '../astrolabe/data/types';
import {
  alidadeTurnForAltitude,
  alidadeTurnForLongitude,
  calendarDay,
  dayIndex,
  onPlate,
  reteTurnFor,
  ruleTurnOver,
  sunOfDay,
  type Turns,
} from '../astrolabe/readings';
import { formatTime } from '../astrolabe/time-table';
import {
  EXAMPLE_DATE,
  RULE_AT_NOON,
  clockMistakes,
  minutesApart,
  namedMistake,
  parseNumber,
  parseTime,
  plateAnswers,
  solarMistakes,
  sunExample,
  type Mistake,
} from './lesson-answers';
import { formatDegrees } from './reading-format';

export type LessonNumber = 1 | 3;

/** The six lessons, of which only some can be opened. */
export const LESSONS: readonly { number: number; title: string; ready: boolean }[] = [
  'Conhece o teu astrolábio',
  'Mede uma altura',
  'As horas pelo Sol',
  'As horas por uma estrela',
  'Quando nasce e se põe o Sol',
  'O céu desta noite',
].map((title, i) => ({ number: i + 1, title, ready: i === 0 || i === 2 }));

/** What can be lit up on the drawing. */
export type Light = 'horizon' | 'zenith' | 'curves' | 'noon' | 'hours' | 'calendar';

export type Side = 'front' | 'back';

/** How a step sets the astrolabe. */
export interface Scene {
  side: Side;
  /** The place of the date on the calendar scale. */
  day: number;
  year: number;
  turns: Turns;
  /** Without the rete and the rule, so that the plate is read alone. */
  plateOnly: boolean;
  lights: readonly Light[];
  /** The altitude, in degrees, of one curve to light up. */
  curve?: number;
  /** Whether the Sun's place is marked on the rete. */
  sun: boolean;
  /** The altitude of the Sun, in radians, whose light falls on the back. */
  rays?: number;
}

export interface Field {
  id: string;
  label: string;
  /** A list to choose from, or else a field to write in. */
  options?: readonly string[];
  /** The keyboard that a phone shows. */
  inputmode?: 'decimal' | 'text';
}

export interface Feedback {
  right: boolean;
  message: string;
  /** The ids of the fields to correct. */
  invalid?: readonly string[];
}

export interface Practice {
  question: string;
  fields: readonly Field[];
  check(answer: Readonly<Record<string, string>>, turns: Turns): Feedback;
  /** The answer in words, for who asks to see it. */
  answer: string;
  /** What the astrolabe shows when the answer is asked for. */
  solution?: Partial<Turns> & { day?: number };
}

export interface Part {
  title: string;
  text: string;
}

export interface Step {
  title: string;
  /** One line under the title. */
  short: string;
  text: readonly string[];
  /** The step in smaller ones. */
  parts?: readonly Part[];
  practice: Practice;
  scene: Scene;
}

export interface Lesson {
  steps: readonly Step[];
  /** Read before the first step. */
  before: readonly string[];
  /** Shown after the last step, as a way to do better. */
  improve?: Part;
}

/** Said before lesson 3, and again to who checks the rete while it shows the sky of now. */
export const EXAMPLE_NOTE = 'Aqui no ecrã treinas com um exemplo: é 11 de agosto e já é de tarde.';

// How an answer is written. Neither is an answer in any municipality, so they give nothing away.
const DEGREES_HINT = '12,5';
const TIME_HINT = '8:05';

const RIGHT: Feedback = { right: true, message: 'Certo!' };
const wrong = (message = 'Ainda não. Tenta outra vez.'): Feedback => ({ right: false, message });
const unreadable = (example: string): Feedback => wrong(`Escreve a resposta assim: ${example}.`);

/** Several answers judged as one, naming the fields to correct. */
function together(fields: readonly Field[], results: readonly Feedback[]): Feedback {
  const failed = fields.filter((_, i) => !results[i].right);
  if (!failed.length) return RIGHT;
  const names = failed.map(({ label }) => `«${label}»`);
  const unread = results.findIndex(({ message }) => message.startsWith('Escreve'));
  const message =
    unread >= 0
      ? `No campo «${fields[unread].label}», escreve a resposta assim: ${DEGREES_HINT}.`
      : `Ainda não. Vê outra vez ${names.length > 1 ? 'os campos' : 'o campo'} ${names.join(' e ')}.`;
  return { right: false, message, invalid: failed.map(({ id }) => id) };
}

const SIDES = ['E, à esquerda', 'O, à direita'];

/** An altitude in degrees, give or take what can be read where it is read. */
function degrees(written: string, right: number, tolerance: number): Feedback {
  const value = parseNumber(written);
  if (value === undefined) return unreadable(DEGREES_HINT);
  return Math.abs(value - right) <= tolerance ? RIGHT : wrong();
}

const zodiacFields: readonly Field[] = [
  { id: 'sign', label: 'Signo', options: SIGN_NAMES },
  { id: 'degree', label: 'Grau', inputmode: 'decimal' },
];

/** A sign and degree, give or take one degree, also across the start of a sign. */
function zodiac(
  answer: Readonly<Record<string, string>>,
  right: { sign: number; degree: number },
): Feedback {
  const sign = SIGN_NAMES.indexOf(answer['sign'] ?? '');
  const degree = parseNumber(answer['degree'] ?? '');
  if (sign < 0 || degree === undefined) {
    const invalid = [...(sign < 0 ? ['sign'] : []), ...(degree === undefined ? ['degree'] : [])];
    const message =
      invalid.length > 1
        ? 'Escolhe o signo e escreve o grau.'
        : sign < 0
          ? 'Escolhe o signo.'
          : 'Escreve o grau.';
    return { ...wrong(message), invalid };
  }
  const difference = Math.abs(sign * 30 + degree - (right.sign * 30 + right.degree));
  if (Math.min(difference, 360 - difference) <= 1) return RIGHT;
  return sign === right.sign
    ? {
        ...wrong('O signo está certo. Conta outra vez os graus na escala do zodíaco.'),
        invalid: ['degree'],
      }
    : {
        ...wrong('O signo não está certo. Vê outra vez a data e lê na mesma ponta da alidade.'),
        invalid: ['sign'],
      };
}

/** A time, give or take one small tick of the hour ring. */
function time(written: string, right: number, mistakes: readonly Mistake[]): Feedback {
  const value = parseTime(written);
  if (value === undefined) return unreadable(TIME_HINT);
  if (minutesApart(value, right) <= 5) return RIGHT;
  const help = namedMistake(value, right, mistakes);
  if (help === 'several') return wrong('Não é bem essa. Revê o lado da placa e a ponta da régua.');
  return wrong(help);
}

function plateLesson(municipality: Municipality): Lesson {
  const answers = plateAnswers(municipality);
  const year = EXAMPLE_DATE.year;
  const day = 0;
  const plate: Scene = {
    side: 'front',
    day,
    year,
    turns: { rete: 0, rule: RULE_AT_NOON, alidade: 0 },
    plateOnly: true,
    lights: [],
    sun: false,
  };
  const paper = ' No teu astrolábio de papel, faz o mesmo.';
  const number = (id: string, label: string): Field => ({ id, label, inputmode: 'decimal' });
  const noonFields = [
    number('longest', 'Dia mais longo, em graus'),
    number('shortest', 'Dia mais curto, em graus'),
  ];
  const ringFields = [number('top', 'Hora em cima'), number('tick', 'Minutos de cada traço')];

  return {
    before: ['Começa pela placa. Tirámos a aranha e a régua, para a veres bem.'],
    steps: [
      {
        title: 'O horizonte',
        short: 'A linha mais grossa.',
        text: [
          'Acima desta linha está o céu que podes ver. Abaixo está o que fica escondido.',
          'Aqui o sul (S) fica em cima e o leste (E) à esquerda, ao contrário dos mapas.',
        ],
        scene: { ...plate, lights: ['horizon'] },
        practice: {
          question: 'Encontra o horizonte, a linha mais grossa. De que lado nasce o Sol?',
          fields: [{ id: 'side', label: 'Lado', options: SIDES }],
          check: (answer) => (answer['side'] === SIDES[0] ? RIGHT : wrong()),
          answer: `Do lado E, à esquerda.${paper}`,
        },
      },
      {
        title: 'O zénite',
        short: 'O ponto por cima da tua cabeça.',
        text: ['O ponto aceso é o zénite.'],
        scene: { ...plate, lights: ['zenith'] },
        practice: {
          question: 'Procura o zénite, o ponto por cima da tua cabeça. A que altura está?',
          fields: [number('altitude', 'Altura, em graus')],
          check: (answer) => degrees(answer['altitude'] ?? '', 90, 0),
          answer: `90°.${paper}`,
        },
      },
      {
        title: 'As curvas de altura',
        short: 'Uma curva para cada altura.',
        text: ['Cada curva junta os pontos do céu que estão à mesma altura.'],
        scene: { ...plate, lights: ['curves'] },
        practice: {
          question:
            'Que curva de altura passa pelo centro? É a altura da Estrela Polar, mais ou menos.',
          fields: [number('altitude', 'Altura, em graus')],
          check: (answer) => degrees(answer['altitude'] ?? '', answers.latitude, 2),
          // Only on the screen: on paper, the washer and the rule cover the centre.
          answer: `${answers.latitude}°, mais ou menos.`,
        },
      },
      {
        title: 'O Sol ao meio-dia',
        short: 'No dia mais longo e no mais curto.',
        text: [
          'Os círculos acesos são os caminhos do Sol nesses dois dias: o pequeno é o do dia mais longo, o grande é o do mais curto. Ao meio-dia solar, o Sol está na linha vertical, para cima do centro.',
        ],
        scene: { ...plate, lights: ['noon'] },
        practice: {
          question:
            'A que altura chega o Sol ao meio-dia solar, no dia mais longo? E no mais curto?',
          fields: noonFields,
          check: (answer) =>
            together(noonFields, [
              degrees(answer['longest'] ?? '', answers.longestNoon, 2),
              degrees(answer['shortest'] ?? '', answers.shortestNoon, 2),
            ]),
          answer: `${answers.longestNoon}° no dia mais longo e ${answers.shortestNoon}° no mais curto.${paper}`,
        },
      },
      {
        title: 'O anel das horas',
        short: 'À volta de tudo.',
        text: ['O anel de fora mostra as horas solares.'],
        scene: { ...plate, lights: ['hours'] },
        practice: {
          question: 'No anel das horas, que hora está em cima? Quanto vale cada traço pequeno?',
          fields: ringFields,
          check: (answer) =>
            together(ringFields, [
              parseNumber((answer['top'] ?? '').replace(':00', '')) === 12 ? RIGHT : wrong(),
              parseNumber(answer['tick'] ?? '') === 5 ? RIGHT : wrong(),
            ]),
          answer: `Em cima está o 12, o meio-dia. Cada traço pequeno vale 5 minutos.${paper}`,
        },
      },
      {
        title: 'O verso',
        short: 'O calendário e o zodíaco.',
        text: [
          'No verso, o calendário diz-te em que lugar do zodíaco está o Sol em cada dia. Põe a borda reta da alidade, a que passa pelo centro, numa data e lê o signo e o grau na mesma ponta.',
        ],
        scene: {
          ...plate,
          side: 'back',
          plateOnly: false,
          lights: ['calendar'],
          turns: { ...plate.turns, alidade: alidadeTurnForLongitude(calendarDay(day).longitude) },
        },
        practice: {
          question: 'No verso, procura o dia 1 de maio. Em que signo e grau está o Sol?',
          fields: zodiacFields,
          check: (answer) => zodiac(answer, answers.firstOfMay),
          answer: `${SIGN_NAMES[answers.firstOfMay.sign]}, ${answers.firstOfMay.degree}°.${paper}`,
          solution: {
            day: answers.firstOfMayDay,
            alidade: alidadeTurnForLongitude(calendarDay(answers.firstOfMayDay).longitude),
          },
        },
      },
    ],
  };
}

function sunLesson(municipality: Municipality): Lesson {
  const example = sunExample(municipality);
  const latitude = municipality.latitude * DEGREE;
  const sun = sunOfDay(example.day);
  const altitude = formatDegrees(example.altitude);
  const table = formatTime(example.table);
  const noon = formatTime(12 * 60 + example.table);
  const date = dayIndex(EXAMPLE_DATE.month, EXAMPLE_DATE.day);
  const noonRete = reteTurnFor(sun, 0);
  const scene: Scene = {
    side: 'front',
    day: date,
    year: EXAMPLE_DATE.year,
    turns: { rete: example.rete, rule: RULE_AT_NOON, alidade: 0 },
    plateOnly: false,
    lights: [],
    sun: true,
  };

  return {
    before: [
      'Escolhe um sítio com sol e sem vento. Vê se a hora é boa: longe do meio-dia solar. Precisas do astrolábio, da tabela das horas (página 9) e de um lápis.',
      EXAMPLE_NOTE,
    ],
    improve: {
      title: 'Para acertares melhor: mede duas vezes',
      text: 'Mede outra vez, ao contrário. Vira o astrolábio, para o Sol ficar do outro lado, e repete as partes 2 a 6 do passo 1, sem demora. Soma as duas alturas e divide por dois.',
    },
    steps: [
      {
        title: 'Mede a altura do Sol',
        short: 'Pela sombra, sem olhares para o Sol.',
        text: ['É no verso que se mede. Lá fora, faz assim:'],
        parts: [
          {
            title: 'Pendura-o.',
            text: 'Segura o astrolábio pelo fio, com o verso virado para ti. Se puderes, prende o fio num gancho ou num ramo: assim ficas com as mãos livres.',
          },
          {
            title: 'Põe-no de perfil para o Sol.',
            text: 'Roda-o até a sombra dele no chão ser só um risco fino.',
          },
          {
            title: 'Põe a mira «Orifício» em cima.',
            text: 'Roda a alidade até a ponta dessa mira ficar em cima, do lado do Sol. A mira «Alvo» fica em baixo, do outro lado.',
          },
          {
            title: 'Segue a sombra.',
            text: 'Vira o verso só um bocadinho para o Sol. A mira «Orifício» faz uma sombra comprida, com uma mancha de luz lá dentro. Roda a alidade até essa sombra cair ao longo dela.',
          },
          {
            title: 'Leva a luz ao alvo.',
            text: 'Volta a pôr o astrolábio de perfil, devagar. A sombra estica até tapar a mira «Alvo», e a mancha de luz sobe pelo alvo. Acerta a alidade até a mancha encher o círculo pequeno.',
          },
          {
            title: 'Lê a altura.',
            text: 'Larga o astrolábio, espera que pare e confirma a mancha. Lê a escala de fora do verso na ponta de cima da alidade, na borda reta que passa pelo centro. Cada traço vale 1°. Anota a altura e a hora do teu relógio, para comparares no fim.',
          },
        ],
        scene: {
          ...scene,
          side: 'back',
          rays: example.altitude * DEGREE,
        },
        practice: {
          question:
            'A linha tracejada do meio é a luz do Sol. Roda a alidade até essa luz passar pelos retângulos das duas pontas, onde ficam as miras. Que altura marca a ponta de cima?',
          fields: [{ id: 'altitude', label: 'Altura, em graus', inputmode: 'decimal' }],
          check: (answer) => degrees(answer['altitude'] ?? '', example.altitude, 1),
          answer: `${altitude}.`,
          solution: { alidade: alidadeTurnForAltitude(example.altitude * DEGREE) },
        },
      },
      {
        title: 'Procura o lugar do Sol',
        short: 'No verso, põe a alidade na data de hoje.',
        text: [
          'No verso, põe a borda da alidade na data de hoje. Na mesma ponta, lê o signo e o grau.',
        ],
        scene: {
          ...scene,
          side: 'back',
          day: 0,
          lights: ['calendar'],
          turns: { ...scene.turns, alidade: alidadeTurnForLongitude(calendarDay(0).longitude) },
        },
        practice: {
          question: 'Põe a alidade em 11 de agosto. Em que signo e grau está o Sol?',
          fields: zodiacFields,
          check: (answer) => zodiac(answer, example.zodiac),
          answer: `${SIGN_NAMES[example.zodiac.sign]}, ${example.zodiac.degree}°.`,
          solution: {
            day: date,
            alidade: alidadeTurnForLongitude(calendarDay(date).longitude),
          },
        },
      },
      {
        title: 'Roda a aranha',
        short: 'O lugar do Sol toca a curva da altura.',
        text: [
          'Na frente, procura esse signo e esse grau na borda graduada do círculo do zodíaco. Roda a aranha até esse ponto tocar a curva da altura que mediste. De manhã, usa o lado E, à esquerda. De tarde, usa o lado O, à direita. As curvas vão de 5 em 5 graus: entre duas, calcula a olho.',
          `É manhã ou tarde? O que conta é o meio-dia solar, não as 12:00 do relógio. O meio-dia solar é às 12:00 mais o valor da tabela. No exemplo, é por volta das ${noon}. Se tiveres dúvidas, espera dez minutos e mede de novo: se o Sol subiu, usa o lado E.`,
        ],
        scene: {
          ...scene,
          curve: example.altitude,
          turns: { ...scene.turns, rete: noonRete },
        },
        practice: {
          question: `No exemplo, o Sol está a ${altitude} e é de tarde. Roda a aranha até o lugar do Sol tocar essa curva, do lado certo.`,
          fields: [],
          check: (_, turns) => {
            const on = onPlate(sun, turns.rete, latitude);
            if (on.side === 'E') {
              return wrong(
                'Quase! Puseste o Sol do lado E, mas neste exemplo já é de tarde. Experimenta o lado O.',
              );
            }
            return Math.abs(toDegrees(on.altitude) - example.altitude) <= 1
              ? RIGHT
              : wrong('Ainda não. Leva o lugar do Sol até à curva acesa.');
          },
          answer: `O lugar do Sol fica na curva dos ${altitude}, do lado O.`,
          solution: { rete: example.rete },
        },
      },
      {
        title: 'Lê a hora solar',
        short: 'Põe a régua sobre o lugar do Sol.',
        text: [
          'Sem mexeres na aranha, põe a borda da régua sobre o lugar do Sol. A ponta desse lado marca a hora solar no anel. Cada traço pequeno vale 5 minutos.',
        ],
        scene: { ...scene, curve: example.altitude, lights: ['hours'] },
        practice: {
          question: 'Põe a régua no lugar do Sol. Que hora solar lês?',
          fields: [{ id: 'time', label: 'Hora solar', inputmode: 'text' }],
          check: (answer) =>
            time(answer['time'] ?? '', example.solarMinutes, solarMistakes(municipality, example)),
          answer: `${formatTime(example.solarMinutes)}.`,
          solution: { rule: ruleTurnOver(onPlate(sun, example.rete, latitude).hourAngle) },
        },
      },
      {
        title: 'Passa para a hora do relógio',
        short: 'Soma o valor da tabela do PDF.',
        text: ['Soma o valor da tabela para a data mais próxima. Já está!'],
        scene: { ...scene, turns: { ...scene.turns, rule: example.rule } },
        practice: {
          question: `Para 11 de agosto, a tabela diz ${table}. Que hora marca o relógio?`,
          fields: [{ id: 'time', label: 'Hora do relógio', inputmode: 'text' }],
          check: (answer) =>
            time(answer['time'] ?? '', example.clockMinutes, clockMistakes(example)),
          answer: `${formatTime(example.solarMinutes)} + ${table} = ${formatTime(example.clockMinutes)}.`,
        },
      },
    ],
  };
}

export const buildLesson = (number: LessonNumber, municipality: Municipality): Lesson =>
  number === 1 ? plateLesson(municipality) : sunLesson(municipality);
