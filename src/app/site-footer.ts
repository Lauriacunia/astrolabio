import { Component } from '@angular/core';

import { DATA_CREDITS, NOTICE } from './astrolabe/data/page-text';

/** Author, notice and data credits, as worded in docs/plan.md. */
@Component({
  selector: 'app-site-footer',
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.scss',
})
export class SiteFooter {
  protected readonly paragraphs = [
    { name: 'notice', runs: NOTICE },
    { name: 'credits', runs: DATA_CREDITS },
  ];
}
