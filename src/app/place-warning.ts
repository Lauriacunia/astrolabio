import { Component } from '@angular/core';

/** The yellow warning that a municipality is missing. */
@Component({
  selector: 'app-place-warning',
  template: `
    <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16">
      <path
        fill="currentColor"
        fill-rule="evenodd"
        d="M8 1 15.5 14.5H.5ZM7.2 6v4h1.6V6Zm0 5.2v1.6h1.6v-1.6Z"
      />
    </svg>
    <span><ng-content /></span>
  `,
  styles: `
    :host {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.25rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--color-warning-border);
      border-radius: 0.25rem;
      background: var(--color-warning-surface);
      color: var(--color-warning-ink);
      font-size: 0.875rem;
      line-height: 1.4;
      text-align: left;
    }

    svg {
      flex: none;
      width: 1rem;
      height: 1rem;
      margin-top: 0.1rem;
    }
  `,
})
export class PlaceWarning {}
