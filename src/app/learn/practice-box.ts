import { Component, DestroyRef, computed, inject, linkedSignal } from '@angular/core';

import { AstrolabeState } from './astrolabe-state';
import { LessonStore } from './lesson-store';
import { EXAMPLE_NOTE, type Feedback } from './lessons';

/** Long enough for a screen reader to notice that the feedback was emptied. */
const PAUSE = 100;

/** The question of the step in hand, with its answer to write and to check. */
@Component({
  selector: 'app-practice-box',
  templateUrl: './practice-box.html',
  styleUrl: './practice-box.scss',
})
export class PracticeBox {
  private readonly store = inject(LessonStore);
  private readonly state = inject(AstrolabeState);

  protected readonly practice = computed(() => this.store.step()?.practice);

  /** A question without fields is answered on the astrolabe itself. */
  private readonly judgesParts = computed(() => this.practice()?.fields.length === 0);
  /** What the feedback is about: the question and, if it judges them, where the parts are. */
  private readonly judged = computed(() => ({
    practice: this.practice(),
    turns: this.judgesParts() ? this.state.turns() : undefined,
  }));
  private pending?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.pending));
  }

  // Each step starts with nothing written.
  private readonly answers = linkedSignal<unknown, Record<string, string>>({
    source: this.practice,
    computation: () => ({}),
  });
  protected readonly feedback = linkedSignal<unknown, Feedback | undefined>({
    source: this.judged,
    computation: () => undefined,
  });
  protected readonly shown = linkedSignal({ source: this.practice, computation: () => false });

  protected value(id: string): string {
    return this.answers()[id] ?? '';
  }

  protected invalid(id: string): boolean {
    const feedback = this.feedback();
    if (!feedback || feedback.right) return false;
    const fields = this.practice()?.fields ?? [];
    // With one field, there is no doubt which one the message is about.
    return feedback.invalid?.includes(id) ?? fields.length === 1;
  }

  protected write(id: string, event: Event): void {
    const { value } = event.target as HTMLInputElement | HTMLSelectElement;
    this.answers.update((answers) => ({ ...answers, [id]: value }));
    clearTimeout(this.pending);
    this.feedback.set(undefined);
  }

  protected check(event: Event): void {
    event.preventDefault();
    // The sky of now is not judged as the answer of the example.
    if (this.judgesParts() && this.state.live()) {
      this.state.leaveLive();
      this.say({ right: false, message: EXAMPLE_NOTE });
      return;
    }
    const feedback = this.practice()?.check(this.answers(), this.state.turns());
    if (!feedback) return;
    this.say(feedback);
    if (feedback.right) this.store.solve(this.store.index());
  }

  protected show(): void {
    if (this.state.live()) this.state.leaveLive();
    const solution = this.practice()?.solution;
    if (solution) this.state.place(solution);
    this.shown.set(true);
    this.store.solve(this.store.index());
  }

  private say(feedback: Feedback): void {
    clearTimeout(this.pending);
    if (this.feedback()?.message !== feedback.message) {
      this.feedback.set(feedback);
      return;
    }
    // The same words again are only announced if the region was empty in between.
    this.feedback.set(undefined);
    const judged = this.judged();
    this.pending = setTimeout(() => {
      if (this.judged() === judged) this.feedback.set(feedback);
    }, PAUSE);
  }
}
