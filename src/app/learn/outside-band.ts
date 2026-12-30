import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { Municipality } from '../astrolabe/data/types';
import { formatTime } from '../astrolabe/time-table';
import { PlaceWarning } from '../place-warning';
import { noMeasureHours } from './lesson-answers';
import type { LessonNumber } from './lessons';

/** What to do with the paper astrolabe, under the open sky. */
@Component({
  selector: 'app-outside-band',
  imports: [PlaceWarning, RouterLink],
  templateUrl: './outside-band.html',
  styleUrl: './outside-band.scss',
})
export class OutsideBand {
  readonly lesson = input.required<LessonNumber>();
  /** The municipality chosen, if one was. */
  readonly municipality = input<Municipality>();
  /** Today, for the hours of the municipality. */
  readonly today = input.required<Date>();

  /** «Escolher o concelho» was asked for. */
  readonly choose = output();
  /** «Como se faz lá fora» was asked for. */
  readonly how = output();

  protected readonly hours = computed(() => {
    const municipality = this.municipality();
    if (!municipality) return undefined;
    const { from, to } = noMeasureHours(municipality, this.today());
    return { from: formatTime(from), to: formatTime(to) };
  });
}
