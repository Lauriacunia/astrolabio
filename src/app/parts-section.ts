import { Component, computed, input } from '@angular/core';

import type { Drawing, Preview } from './preview/preview.types';

interface Part {
  name: string;
  /** A real fact about the part, in the monospaced face. */
  note: string;
  wide?: true;
  drawing: (preview: Preview) => Drawing;
}

/** In the order in which they are put on the pin, the body shown by both of its faces. */
const PARTS: readonly Part[] = [
  { name: 'Régua', note: 'Na frente, por cima', wide: true, drawing: (p) => p.parts.rule },
  { name: 'Aranha A', note: 'Película transparente', drawing: (p) => p.parts.filmRete },
  { name: 'Aranha B', note: 'Cartolina recortada', drawing: (p) => p.parts.paperRete },
  { name: 'Frente', note: 'Corpo com a placa do concelho', drawing: (p) => p.front },
  { name: 'Verso', note: 'Escalas de altura, signos e datas', drawing: (p) => p.parts.back },
  { name: 'Alidade', note: 'No verso, com as miras', wide: true, drawing: (p) => p.parts.alidade },
];

@Component({
  selector: 'app-parts-section',
  templateUrl: './parts-section.html',
  styleUrl: './parts-section.scss',
})
export class PartsSection {
  readonly preview = input<Preview>();

  protected readonly parts = computed(() => {
    const preview = this.preview();
    return PARTS.map((part) => ({ ...part, image: preview && part.drawing(preview) }));
  });
}
