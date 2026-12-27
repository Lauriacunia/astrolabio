import { Component, computed, input } from '@angular/core';

import { assemblySteps, coverText } from './astrolabe/data/instructions-text';
import { SUN_WARNING } from './astrolabe/data/page-text';
import type { Parts } from './preview/preview.types';
import { PrintSettings } from './print-settings';

/** The PDF writes bold text between `**`. */
const runs = (text: string) => text.split('**').map((run, i) => ({ text: run, bold: i % 2 === 1 }));

/** Materials, the two retes and the steps, in the words of the PDF. */
@Component({
  selector: 'app-make-section',
  imports: [PrintSettings],
  templateUrl: './make-section.html',
  styleUrl: './make-section.scss',
})
export class MakeSection {
  /** For the numbers of the two retes, counted on their drawings. */
  readonly parts = input<Parts>();

  private readonly text = computed(() => {
    const parts = this.parts();
    return coverText({
      place: '',
      latitude: '',
      stars: parts?.paperStars ?? 0,
      openings: parts?.paperOpenings ?? 0,
    });
  });

  protected readonly intro = computed(() => this.text().intro);
  protected readonly materials = computed(() => this.text().materials);
  protected readonly notes = computed(() => [this.text().tools, this.text().difficulty].map(runs));
  protected readonly warning = SUN_WARNING;
  /** The headings do not depend on the number of openings. */
  protected readonly steps = assemblySteps(0).map((step) => step.heading);

  /** One entry for each rete: what it needs, its stars, the work and how hard it is. */
  protected readonly retes = computed(() => {
    const [[, ...names], ...rows] = this.text().retes;
    return names.map((name, column) => ({
      name,
      rows: rows.map(([label, ...cells]) => ({
        label,
        // A dash rather than a wrong number while the drawings have not been counted.
        value: !this.parts() && /\b0\b/.test(cells[column]) ? '—' : cells[column],
      })),
    }));
  });
}
