import { Component, computed, inject, linkedSignal, resource } from '@angular/core';

import { BrandMark } from './brand-mark';
import { DownloadPanel } from './download-panel';
import { HeroVisual } from './hero-visual';
import { MakeSection } from './make-section';
import { PartsSection } from './parts-section';
import { PlaceStore } from './place-store';
import { PreviewBuilder } from './preview/preview-builder';
import type { Parts, Preview } from './preview/preview.types';
import { PrintSettings } from './print-settings';
import { Reveal } from './reveal';
import { SiteFooter } from './site-footer';
import { YourAstrolabe } from './your-astrolabe';

/** Shown, and named as an example, until a municipality is chosen. */
const EXAMPLE = 'porto';

@Component({
  selector: 'app-root',
  imports: [
    BrandMark,
    DownloadPanel,
    HeroVisual,
    MakeSection,
    PartsSection,
    PrintSettings,
    Reveal,
    SiteFooter,
    YourAstrolabe,
  ],
  providers: [PlaceStore],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly place = inject(PlaceStore);
  private readonly builder = inject(PreviewBuilder);

  /** The municipality to draw. The example is not a choice: it stays out of the address. */
  private readonly shown = computed(
    () => this.place.selected() ?? this.place.all().find(({ slug }) => slug === EXAMPLE),
  );
  protected readonly example = computed(() => !this.place.selected());

  /** The top of this page. The base address is `/`, so a bare `#top` would drop `?place=`. */
  protected readonly top = computed(() => {
    const slug = this.place.selected()?.slug;
    return slug ? `?place=${slug}#top` : '#top';
  });

  private readonly drawing = resource({
    params: () => this.shown(),
    loader: ({ params, abortSignal }) => this.builder.build(params, abortSignal),
  });
  protected readonly failed = computed(() => !!this.drawing.error());
  /** No drawing is coming: it failed, or the list it is chosen from did. */
  protected readonly unavailable = computed(
    () => this.failed() || !!this.place.municipalities.error(),
  );

  /** The last drawing stays while the next one is made. It names its own municipality. */
  protected readonly preview = linkedSignal<
    { value: Preview | undefined; failed: boolean },
    Preview | undefined
  >({
    source: () => ({
      value: this.drawing.hasValue() ? this.drawing.value() : undefined,
      failed: this.failed(),
    }),
    computation: ({ value, failed }, previous) => (failed ? undefined : (value ?? previous?.value)),
  });
  protected readonly updating = computed(() => this.drawing.isLoading());

  /** The retes do not change with the municipality, so a later failure does not lose them. */
  protected readonly parts = linkedSignal<Preview | undefined, Parts | undefined>({
    source: this.preview,
    computation: (preview, previous) => preview?.parts ?? previous?.value,
  });
}
