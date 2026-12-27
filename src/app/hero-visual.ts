import { Component, computed, input, linkedSignal, signal } from '@angular/core';

import { AstrolabeView } from './astrolabe-view';
import type { Preview } from './preview/preview.types';

/**
 * The large visual of the hero: the assembled astrolabe in 3D, with the flat drawing before it is
 * ready and whenever it cannot be shown.
 */
@Component({
  selector: 'app-hero-visual',
  imports: [AstrolabeView],
  templateUrl: './hero-visual.html',
  styleUrl: './hero-visual.scss',
})
export class HeroVisual {
  readonly preview = input<Preview>();
  readonly example = input.required<boolean>();
  readonly failed = input.required<boolean>();
  readonly updating = input.required<boolean>();

  /** The flat drawing has been shown once. */
  protected readonly loaded = signal(false);
  private readonly drawable = computed(() => !!this.preview());
  /** The 3D view is on top of the drawing. A drawing that is lost takes the view with it. */
  protected readonly solid = linkedSignal({ source: this.drawable, computation: () => false });
}
