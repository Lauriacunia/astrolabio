import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { titlePlace } from './astrolabe/data/page-text';
import type { Municipality } from './astrolabe/data/types';
import { loadMunicipalities } from './astrolabe/load-municipalities';
import { PdfDownload } from './pdf-download';
import { SiteFooter } from './site-footer';

interface Result {
  municipality: Municipality;
  failed: boolean;
}

@Component({
  selector: 'app-root',
  imports: [SiteFooter],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  private readonly pdf = inject(PdfDownload);
  private readonly injector = inject(Injector);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('downloadButton');
  private readonly select = viewChild.required<ElementRef<HTMLSelectElement>>('placeSelect');

  protected readonly municipalities = resource({ loader: loadMunicipalities });
  protected readonly all = computed(() =>
    this.municipalities.hasValue() ? this.municipalities.value() : [],
  );

  /** The municipality named by `?place=`, which is the only record of the choice. */
  protected readonly selected = computed(() => {
    const slug = this.params()?.get('place')?.toLowerCase();
    return this.all().find((municipality) => municipality.slug === slug);
  });

  /** The download was asked for without a municipality. Choosing one clears the warning. */
  protected readonly missing = linkedSignal({ source: this.selected, computation: () => false });

  /** The button was pressed before there was a list to choose from. */
  private readonly tooSoon = linkedSignal({
    source: () => this.municipalities.isLoading(),
    computation: () => false,
  });

  protected readonly generating = signal(false);
  /**
   * The result of the last download, until another municipality is chosen. One that arrives after
   * the choice has changed is still shown, and names its own municipality.
   */
  private readonly result = linkedSignal<unknown, Result | undefined>({
    source: this.selected,
    computation: () => undefined,
  });
  /** How the municipality of a failed download is named. */
  protected readonly failedPlace = computed(() => {
    const result = this.result();
    return result?.failed ? titlePlace(result.municipality, this.all()) : undefined;
  });
  protected readonly status = computed(() => {
    if (this.generating()) return 'A gerar o PDF…';
    if (this.tooSoon()) return 'Os concelhos ainda estão a carregar. Aguarde um momento.';
    const result = this.result();
    return result && !result.failed ? `PDF pronto: ${fileName(result.municipality.slug)}` : '';
  });

  constructor() {
    // Writes the address as the slug is spelt, when `?place=` differs only in upper or lower case.
    effect(() => {
      const slug = this.selected()?.slug;
      if (slug && slug !== this.params()?.get('place')) untracked(() => this.choose(slug));
    });
  }

  protected choose(slug: string): void {
    void this.router.navigate([], {
      queryParams: { place: slug || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected download(): void {
    if (this.generating()) return;
    const municipality = this.selected();
    if (municipality) void this.generate(municipality);
    else if (this.municipalities.isLoading()) this.tooSoon.set(true);
    // With no list to choose from, the page already says what is wrong.
    else if (this.municipalities.hasValue()) this.warn();
  }

  protected reload(): void {
    // The retry button goes away, so the focus moves to the list first.
    this.select().nativeElement.focus();
    this.municipalities.reload();
  }

  protected retry(): void {
    const result = this.result();
    if (!result) return;
    // The retry button goes away, so the focus moves to the download button first.
    this.button().nativeElement.focus();
    // The municipality that failed, which may no longer be the chosen one.
    void this.generate(result.municipality);
  }

  private async generate(municipality: Municipality): Promise<void> {
    if (this.generating()) return;
    this.generating.set(true);
    this.result.set(undefined);
    let failed = false;
    try {
      this.pdf.save(await this.pdf.create(municipality), fileName(municipality.slug));
    } catch (error) {
      console.error(error);
      failed = true;
    }
    this.result.set({ municipality, failed });
    this.generating.set(false);
  }

  private warn(): void {
    this.missing.set(true);
    // After rendering, so that a screen reader finds the warning on the list it moves to.
    afterNextRender(() => this.select().nativeElement.focus(), { injector: this.injector });
  }
}

const fileName = (slug: string): string => `astrolabio-${slug}.pdf`;
