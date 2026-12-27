import { Component, computed, input } from '@angular/core';

import { SUN_WARNING } from './astrolabe/data/page-text';
import { INTRO, MATERIALS, NOTES, RETES_INTRO, STEPS, retes } from './make-section-text';
import type { Parts } from './preview/preview.types';
import { PrintSettings } from './print-settings';

const runs = (text: string) => text.split('**').map((run, i) => ({ text: run, bold: i % 2 === 1 }));

/** Materials, the two retes and the steps, shorter than in the PDF. */
@Component({
  selector: 'app-make-section',
  imports: [PrintSettings],
  templateUrl: './make-section.html',
  styleUrl: './make-section.scss',
})
export class MakeSection {
  /** For the numbers of the two retes, counted on their drawings. */
  readonly parts = input<Parts>();

  protected readonly intro = runs(INTRO);
  protected readonly warning = SUN_WARNING;
  protected readonly materials = MATERIALS;
  protected readonly notes = NOTES.map(runs);
  protected readonly retesIntro = RETES_INTRO;
  protected readonly steps = STEPS;

  protected readonly retes = computed(() => {
    const parts = this.parts();
    return retes(parts && { stars: parts.paperStars, openings: parts.paperOpenings });
  });
}
