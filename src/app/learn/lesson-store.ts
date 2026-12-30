import { Service, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { EXAMPLE, PlaceStore } from '../place-store';
import { buildLesson, type LessonNumber } from './lessons';

/** The open lesson, its step, and the questions already answered. */
@Service({ autoProvided: false })
export class LessonStore {
  private readonly place = inject(PlaceStore);
  private readonly router = inject(Router);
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

  /** `?step=` in the address, from 1, and here from 0. A step chosen is held until it is there. */
  private readonly asked = linkedSignal({
    source: this.params,
    computation: (params) => Number(params?.get('step')) - 1,
  });
  /** Anything but a step of the open lesson is the first. */
  readonly index = computed(() => {
    const index = this.asked();
    return Number.isInteger(index) && index >= 0 && index <= this.last() ? index : 0;
  });
  readonly step = computed(() => this.lesson()?.steps[this.index()]);

  /** The answers are those of a municipality: another one starts again. */
  private readonly solvedState = linkedSignal<unknown, ReadonlySet<string>>({
    source: this.municipality,
    computation: () => new Set(),
  });

  private readonly last = computed(() => (this.lesson()?.steps.length ?? 1) - 1);

  /** To a step, which the address then names, so that a reload comes back to it. */
  go(index: number): void {
    const to = Math.min(Math.max(index, 0), this.last());
    this.asked.set(to);
    void this.router.navigate([], {
      queryParams: { step: to + 1 },
      queryParamsHandling: 'merge',
      // Back leaves the lesson, not the step.
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  /** Whether a step of the open lesson has its answer, given or shown. */
  solved(index: number): boolean {
    return this.solvedState().has(`${this.number()}.${index}`);
  }

  solve(index: number): void {
    this.solvedState.update((solved) => new Set(solved).add(`${this.number()}.${index}`));
  }
}
