import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SUN_WARNING } from './astrolabe/data/page-text';
import { ALSO, INTRO, MATERIALS, NOTES, RETES_INTRO, STEPS, retes } from './make-section-text';
import type { Drawing, Parts } from './preview/preview.types';
import { PlaceStore } from './place-store';
import { PrintSettings } from './print-settings';
import { Reveal } from './reveal';

const runs = (text: string) => text.split('**').map((run, i) => ({ text: run, bold: i % 2 === 1 }));

/** Materials, the two retes and the steps, shorter than in the PDF. */
@Component({
  selector: 'app-make-section',
  imports: [PrintSettings, Reveal, RouterLink],
  templateUrl: './make-section.html',
  styleUrls: ['./make-section.scss', './step-path.scss'],
})
export class MakeSection {
  /** For the two retes and the drawings that are the same everywhere. */
  readonly parts = input<Parts>();
  /** The drawings of the steps for the municipality. */
  readonly steps = input<readonly Drawing[]>();

  /** `?place=`, which the link to the lessons keeps. */
  protected readonly place = inject(PlaceStore).slug;

  protected readonly intro = runs(INTRO);
  protected readonly warning = SUN_WARNING;
  protected readonly materials = MATERIALS;
  protected readonly also = ALSO;
  protected readonly notes = NOTES.map(runs);
  protected readonly retesIntro = RETES_INTRO;

  protected readonly path = computed(() => {
    const drawn = this.steps();
    const shared = this.parts()?.steps;
    return STEPS.map((title, i) => ({ title, drawing: drawn?.[i] ?? shared?.[i] }));
  });

  protected readonly retes = computed(() => {
    const parts = this.parts();
    const [film, paper] = retes(
      parts && { stars: parts.paperStars, openings: parts.paperOpenings },
    );
    return [
      { ...film, drawing: parts?.filmFigure },
      { ...paper, drawing: parts?.paperFigure },
    ];
  });
}
