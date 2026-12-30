import { Component, ElementRef, computed, inject, output, viewChild } from '@angular/core';

import { LessonStore } from './lesson-store';

/** The steps of the open lesson, and what the one in hand says. */
@Component({
  selector: 'app-lesson-steps',
  templateUrl: './lesson-steps.html',
  styleUrl: './lesson-steps.scss',
})
export class LessonSteps {
  private readonly store = inject(LessonStore);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly how = viewChild<ElementRef<HTMLElement>>('how');

  protected readonly lesson = this.store.lesson;
  protected readonly number = this.store.number;
  protected readonly index = this.store.index;
  protected readonly step = this.store.step;
  protected readonly last = computed(() => this.index() === (this.lesson()?.steps.length ?? 0) - 1);

  /** A step was chosen from the list. */
  readonly chosen = output<number>();

  /** To the text of the step in hand, which a screen reader then reads. */
  focus(): void {
    this.heading()?.nativeElement.focus();
  }

  /** Opens the parts of the step in hand and takes the focus to them. */
  showParts(): void {
    const summary = this.how()?.nativeElement;
    if (!summary) return;
    summary.closest('details')!.open = true;
    summary.focus();
  }
}
