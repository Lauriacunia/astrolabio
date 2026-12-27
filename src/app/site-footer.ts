import { Component } from '@angular/core';

import { DATA_CREDITS, NOTICE } from './astrolabe/data/page-text';
import { BrandMark } from './brand-mark';

/** Author, notice and data credits, as worded in docs/plan.md. */
@Component({
  selector: 'app-site-footer',
  imports: [BrandMark],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.scss',
})
export class SiteFooter {
  protected readonly paragraphs = [
    { name: 'notice', runs: NOTICE },
    { name: 'credits', runs: DATA_CREDITS },
  ];
}
