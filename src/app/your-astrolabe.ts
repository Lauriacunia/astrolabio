import { Component, input } from '@angular/core';

import type { Preview } from './preview/preview.types';
import { Reveal } from './reveal';

/** The plate of the municipality, with its named points and its numbers. */
@Component({
  selector: 'app-your-astrolabe',
  imports: [Reveal],
  templateUrl: './your-astrolabe.html',
  styleUrl: './your-astrolabe.scss',
})
export class YourAstrolabe {
  readonly preview = input<Preview>();
  readonly example = input.required<boolean>();
  readonly failed = input.required<boolean>();
}
