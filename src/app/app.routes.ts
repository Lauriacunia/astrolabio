import type { Routes } from '@angular/router';

import { HomePage } from './home-page';
import { orFailure } from './load-failed';

export const routes: Routes = [
  {
    path: '',
    component: HomePage,
    title: 'Astrolab: constrói o teu astrolábio grátis',
    data: {
      description:
        'Escolhe o teu concelho, em Portugal, e descarrega grátis um PDF com um astrolábio para imprimir e montar. Inclui as instruções.',
    },
  },
  {
    path: 'aprender',
    loadComponent: () => orFailure(import('./learn/learn-page').then((m) => m.LearnPage)),
    title: 'Aprende a usar o teu astrolábio · Astrolab',
    data: {
      description:
        'Aprende a usar um astrolábio: experimenta no ecrã com o astrolábio do teu concelho, roda as peças e lê a altura, o lugar do Sol e as horas.',
    },
  },
  { path: '**', redirectTo: '' },
];
