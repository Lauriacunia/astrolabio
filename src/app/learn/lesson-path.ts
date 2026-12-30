import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LessonStore } from './lesson-store';
import { LESSONS } from './lessons';

/** The path of the six lessons. The open one is named in the address. */
@Component({
  selector: 'app-lesson-path',
  imports: [RouterLink],
  template: `
    <nav aria-label="Caminho das seis lições">
      <ol role="list">
        @for (lesson of lessons; track lesson.number) {
          <li [class.soon]="!lesson.ready" [class.open]="lesson.number === store.number()">
            @if (lesson.ready) {
              <a
                routerLink="/aprender"
                [queryParams]="{
                  place: place(),
                  lesson: lesson.number,
                  step:
                    lesson.number === store.number() && store.index() ? store.index() + 1 : null,
                }"
                scroll="manual"
                [attr.aria-current]="lesson.number === store.number() ? 'page' : null"
              >
                <span class="number">{{ lesson.number }}</span>
                <span class="title">{{ lesson.title }}</span>
              </a>
            } @else {
              <span class="closed">
                <span class="number">{{ lesson.number }}</span>
                <span class="title">{{ lesson.title }}</span>
                <span class="label when">em breve</span>
              </span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styleUrl: './lesson-path.scss',
})
export class LessonPath {
  protected readonly store = inject(LessonStore);
  protected readonly lessons = LESSONS;
  /** `?place=`, which the links keep. */
  readonly place = input.required<string | null>();
}
