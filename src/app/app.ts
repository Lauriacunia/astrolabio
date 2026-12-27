import {
  Component,
  ElementRef,
  computed,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { loadMunicipalities, normalize } from './municipality-search';
import { PdfDownload } from './pdf-download';
import { SiteFooter } from './site-footer';

@Component({
  selector: 'app-root',
  imports: [SiteFooter],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  private readonly pdf = inject(PdfDownload);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('downloadButton');

  protected readonly municipalities = resource({ loader: loadMunicipalities });
  private readonly all = computed(() =>
    this.municipalities.hasValue() ? this.municipalities.value() : [],
  );

  /** The municipality named by `?place=`, which is the only record of the choice. */
  protected readonly selected = computed(() => {
    const slug = this.params()?.get('place');
    return this.all().find((municipality) => municipality.slug === slug);
  });

  protected readonly search = signal('');
  private readonly matches = computed(() => {
    const wanted = normalize(this.search());
    return new Set(this.all().filter(({ name }) => normalize(name).includes(wanted)));
  });
  /** What the search finds, and always the chosen one, so that the list still shows it. */
  protected readonly options = computed(() =>
    this.all().filter((m) => this.matches().has(m) || m === this.selected()),
  );
  protected readonly found = computed(() => {
    if (!this.municipalities.hasValue()) return '';
    const count = this.matches().size;
    if (!count) return 'Nenhum concelho encontrado';
    return count === 1 ? '1 concelho' : `${count} concelhos`;
  });

  protected readonly generating = signal(false);
  private readonly lastResult = signal<{ slug: string; failed: boolean } | undefined>(undefined);
  /** The result of the last download, while its municipality is still the chosen one. */
  private readonly result = computed(() => {
    const last = this.lastResult();
    return last && last.slug === this.selected()?.slug ? last : undefined;
  });
  protected readonly failed = computed(() => this.result()?.failed ?? false);
  protected readonly status = computed(() => {
    if (this.generating()) return 'A gerar o PDF…';
    const result = this.result();
    return result && !result.failed ? `PDF pronto: ${fileName(result.slug)}` : '';
  });

  protected choose(slug: string): void {
    void this.router.navigate([], {
      queryParams: { place: slug || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected async download(): Promise<void> {
    const municipality = this.selected();
    if (!municipality || this.generating()) return;
    const { slug } = municipality;
    this.generating.set(true);
    this.lastResult.set(undefined);
    let failed = false;
    try {
      this.pdf.save(await this.pdf.create(municipality), fileName(slug));
    } catch (error) {
      console.error(error);
      failed = true;
    }
    this.lastResult.set({ slug, failed });
    this.generating.set(false);
  }

  protected retry(): void {
    // The retry button goes away, so the focus moves to the download button first.
    this.button().nativeElement.focus();
    void this.download();
  }
}

const fileName = (slug: string): string => `astrolabio-${slug}.pdf`;
