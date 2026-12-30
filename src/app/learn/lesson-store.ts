import { Service, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import { EXAMPLE, PlaceStore } from '../place-store';
import { buildLesson, type LessonNumber } from './lessons';

/** The open lesson, its step, and the questions already answered. */
@Service({ autoProvided: false })
export class LessonStore {
  private readonly place = inject(PlaceStore);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);

  /** `?lesson=` in the address. Anything but a lesson that can be opened is the first. */
  readonly number = computed<LessonNumber>(() => (this.params()?.get('lesson') === '3' ? 3 : 1));

  /** The municipality chosen, or else the example. */
  readonly municipality = computed(
    () => this.place.selected() ?? this.place.all().find(({ slug }) => slug === EXAMPLE),
  );
  readonly lesson = computed(() => {
    const municipality = this.municipality();
    return municipality ? buildLesson(this.number(), municipality) : undefined;
  });

  private readonly stepState = linkedSignal({ source: this.number, computation: () => 0 });
  readonly index = this.stepState.asReadonly();
  readonly step = computed(() => this.lesson()?.steps[this.index()]);

  /** The answers are those of a municipality: another one starts again. */
  private readonly solvedState = linkedSignal<unknown, ReadonlySet<string>>({
    source: this.municipality,
    computation: () => new Set(),
  });

  go(index: number): void {
    const last = (this.lesson()?.steps.length ?? 1) - 1;
    this.stepState.set(Math.min(Math.max(index, 0), last));
  }

  /** Whether a step of the open lesson has its answer, given or shown. */
  solved(index: number): boolean {
    return this.solvedState().has(`${this.number()}.${index}`);
  }

  solve(index: number): void {
    this.solvedState.update((solved) => new Set(solved).add(`${this.number()}.${index}`));
  }
}
