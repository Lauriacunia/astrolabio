import { Component, input } from '@angular/core';

import type { Preview } from './preview/preview.types';

/**
 * The large visual of the hero: today the flat drawing of the assembled astrolabe. The 3D view is
 * to take its place here, with this drawing as its fallback.
 */
@Component({
  selector: 'app-hero-visual',
  templateUrl: './hero-visual.html',
  styleUrl: './hero-visual.scss',
})
export class HeroVisual {
  readonly preview = input<Preview>();
  readonly example = input.required<boolean>();
  readonly failed = input.required<boolean>();
  readonly updating = input.required<boolean>();
}
