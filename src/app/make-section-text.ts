// The page's own short versions of materials, retes and steps, as written in docs/web-copy.md. The
// PDF has its own, in astrolabe/data/instructions-text.ts. `**` turns bold on and off.
//
// `\u00a0` is a non-breaking space: it keeps a number on the same line as its unit.

import { CARD_RETE_SUN_LIMIT } from './astrolabe/data/page-text';

export const INTRO =
  'Imprime, recorta, cola e junta tudo. Não precisas de saber astronomia para o montar. **Cortar o cartão com o x-ato é trabalho para um adulto.**';

/** A material: how many, what, and the rest of what there is to know about it. */
export interface Material {
  count: string;
  name: string;
  detail: string;
}

export const MATERIALS: readonly Material[] = [
  {
    count: '6',
    name: 'folhas de papel normal',
    detail:
      'De 80 a 120\u00a0g/m²: 2 para as peças e 4 para os textos (mais 1, se quiseres a capa)',
  },
  {
    count: '2',
    name: 'folhas de cartolina, no máximo',
    detail:
      'De 200 a 300\u00a0g/m²: 1 folha, ou 2 com a aranha\u00a0B. Vê o máximo que a tua impressora aceita',
  },
  { count: '1', name: 'folha de película transparente', detail: 'Só para a aranha\u00a0A' },
  {
    count: '1',
    name: 'cartão rígido, 20 × 23\u00a0cm',
    detail: 'De 1,5 a 2\u00a0mm, com pelo menos esse tamanho',
  },
  {
    count: '1',
    name: 'atache',
    detail: 'Prego de latão com duas pernas que se abrem, de 20 a 30\u00a0mm',
  },
  {
    count: '2',
    name: 'anilhas',
    detail:
      'Com 20\u00a0mm de diâmetro, no máximo, e um furo mais pequeno do que a cabeça do atache',
  },
];

export const ALSO = 'E ainda: cola em stick, fita-cola transparente e 50\u00a0cm de fio.';

export const NOTES = [
  '**Ferramentas:** tesoura, x-ato, régua de metal, base de corte, agulha grossa e dois alfinetes. Para testar: um peso pequeno, como uma porca.',
  '**Dificuldade:** média. Cortar o cartão com o x-ato é trabalho para um adulto.',
];

export const RETES_INTRO =
  'As duas mostram o céu da mesma maneira. Mudam o material, o número de estrelas e o trabalho.';

/** The two retes. Without the counts of the drawings, a dash stands rather than a wrong number. */
export function retes(counts?: { stars: number; openings: number }) {
  const rows = (need: string, stars: string, work: string, difficulty: string) => [
    { label: 'Precisas de', value: need },
    { label: 'Estrelas', value: stars },
    { label: 'Trabalho', value: work },
    { label: 'Dificuldade', value: difficulty },
  ];
  return [
    {
      letter: 'A',
      name: 'Película',
      page: 'página\u00a04',
      note: undefined,
      rows: rows(
        'Película própria para a tua impressora, ou uma loja de cópias',
        'Muitas, com as linhas das constelações',
        'Recortar um círculo',
        'Fácil',
      ),
    },
    {
      letter: 'B',
      name: 'Cartolina',
      page: 'página\u00a05',
      note: CARD_RETE_SUN_LIMIT,
      rows: rows(
        'Cartolina e x-ato',
        counts ? `${counts.stars} estrelas brilhantes, quase todas na ponta de um bico` : '—',
        counts ? `Recortar ${counts.openings} aberturas` : '—',
        'Média, com ajuda de um adulto',
      ),
    },
  ];
}

export const STEPS = [
  'Imprime e confirma os 100\u00a0mm',
  'Cola o verso',
  'Alinha e cola a frente',
  'Recorta o corpo (trabalho para um adulto)',
  'Faz a aranha: só uma',
  'Recorta a régua e a alidade',
  'Faz as miras',
  'Junta tudo',
  'Põe o fio',
];
