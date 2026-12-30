import { Component, input } from '@angular/core';

import { Reveal } from '../reveal';

export interface Reading {
  label: string;
  /** Nothing until the reader has found it. */
  value: string | undefined;
  note: string;
}

/** What has been read, as text, in boxes joined in the order in which it is read. */
@Component({
  selector: 'app-readings-chain',
  imports: [Reveal],
  templateUrl: './readings-chain.html',
  styleUrl: './readings-chain.scss',
})
export class ReadingsChain {
  readonly readings = input.required<readonly Reading[]>();
}
