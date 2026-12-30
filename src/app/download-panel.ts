import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { titlePlace } from './astrolabe/data/page-text';
import type { Municipality } from './astrolabe/data/types';
import { PdfDownload } from './pdf-download';
import { PlaceSelect } from './place-select';
import { PlaceStore } from './place-store';
import { PlaceWarning } from './place-warning';

interface Result {
  municipality: Municipality;
  failed: boolean;
}

/** The list of municipalities, the download button and what they have to say. */
@Component({
  selector: 'app-download-panel',
  imports: [PlaceSelect, PlaceWarning, RouterLink],
  templateUrl: './download-panel.html',
  styleUrl: './download-panel.scss',
})
export class DownloadPanel {
  private readonly place = inject(PlaceStore);
  private readonly pdf = inject(PdfDownload);
  private readonly injector = inject(Injector);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('downloadButton');
  private readonly select = viewChild.required(PlaceSelect);

  protected readonly municipalities = this.place.municipalities;
  private readonly all = this.place.all;
  protected readonly selected = this.place.selected;
  protected readonly slug = this.place.slug;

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
  protected readonly done = computed(() => this.result()?.failed === false);
  protected readonly status = computed(() => {
    if (this.generating()) return 'O teu PDF está a ser criado. Espera um bocadinho.';
    if (this.tooSoon()) return 'Os concelhos ainda estão a carregar. Espera só um momento.';
    const result = this.result();
    if (!result || result.failed) return '';
    return `Já está! O teu PDF chama-se ${fileName(result.municipality.slug)}. Antes de o imprimires, vê as definições aqui em baixo.`;
  });

  protected download(): void {
    if (this.generating()) return;
    const municipality = this.selected();
    if (municipality) void this.generate(municipality);
    else if (this.municipalities.isLoading()) this.tooSoon.set(true);
    // With no list to choose from, the page already says what is wrong.
    else if (this.municipalities.hasValue()) this.warn();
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
    afterNextRender(() => this.select().focus(), { injector: this.injector });
  }
}

const fileName = (slug: string): string => `astrolabio-${slug}.pdf`;
