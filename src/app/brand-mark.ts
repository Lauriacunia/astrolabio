import { Component } from '@angular/core';

/** The mark of public/logo.svg, inline so that it takes the colour of the text around it. */
@Component({
  selector: 'app-brand-mark',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M13.14 33.33A22 22 0 0 0 50.86 33.33A20 20 0 1 1 13.14 33.33ZM32 23.0C32.56 29.9 33.6 30.94 40.5 31.5C33.6 32.06 32.56 33.1 32 40.0C31.44 33.1 30.4 32.06 23.5 31.5C30.4 30.94 31.44 29.9 32 23.0Z"
      />
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="4"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M27 8V20.64A20 20 0 1 0 37 20.64V8M21.5 8H42.5"
      />
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 2rem;
      height: 2rem;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class BrandMark {}
