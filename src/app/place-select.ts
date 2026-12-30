import { Component, ElementRef, inject, input, viewChild } from '@angular/core';

import { PlaceStore } from './place-store';

/**
 * The browser's own list of municipalities, with what it says when it does not load. What is
 * projected, such as a warning, goes under the list.
 */
@Component({
  selector: 'app-place-select',
  templateUrl: './place-select.html',
  styleUrl: './place-select.scss',
})
export class PlaceSelect {
  private readonly place = inject(PlaceStore);
  private readonly select = viewChild.required<ElementRef<HTMLSelectElement>>('placeSelect');

  readonly invalid = input(false);
  readonly describedBy = input<string | null>(null);

  protected readonly municipalities = this.place.municipalities;
  protected readonly all = this.place.all;
  protected readonly selected = this.place.selected;

  focus(): void {
    this.select().nativeElement.focus();
  }

  protected choose(slug: string): void {
    this.place.choose(slug);
  }

  protected reload(): void {
    // The retry button goes away, so the focus moves to the list first.
    this.focus();
    this.municipalities.reload();
  }
}
