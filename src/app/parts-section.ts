import { Component, computed, input } from '@angular/core';

import { ExplodedView } from './exploded-view';
import type { Drawing, Preview } from './preview/preview.types';
import { Reveal } from './reveal';

interface Part {
  name: string;
  /** A real fact about the part, in the monospaced face. */
  note: string;
  wide?: true;
  drawing: (preview: Preview) => Drawing;
}

/** In the order in which they are put on the pin, the body shown by both of its faces. */
const PARTS: readonly Part[] = [
  { name: 'Régua', note: 'Na frente, marca a hora', wide: true, drawing: (p) => p.parts.rule },
  { name: 'Aranha A', note: 'Mapa das estrelas, em película', drawing: (p) => p.parts.filmRete },
  { name: 'Aranha B', note: 'Mapa das estrelas, em cartolina', drawing: (p) => p.parts.paperRete },
  { name: 'Frente', note: 'Horas à volta, placa ao centro', drawing: (p) => p.front },
  { name: 'Verso', note: 'Escalas de altura, signos e datas', drawing: (p) => p.parts.back },
  {
    name: 'Alidade',
    note: 'No verso, mede alturas com as miras',
    wide: true,
    drawing: (p) => p.parts.alidade,
  },
];

@Component({
  selector: 'app-parts-section',
  imports: [ExplodedView, Reveal],
  templateUrl: './parts-section.html',
  styleUrl: './parts-section.scss',
})
export class PartsSection {
  readonly preview = input<Preview>();
  /** What the drawings are made from has failed to load. */
  readonly unavailable = input(false);

  protected readonly parts = computed(() => {
    const preview = this.preview();
    return PARTS.map((part) => ({ ...part, image: preview && part.drawing(preview) }));
  });
}
