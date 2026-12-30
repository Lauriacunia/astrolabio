import { Component, computed, inject, linkedSignal, resource } from '@angular/core';

import { DownloadPanel } from './download-panel';
import { HeroVisual } from './hero-visual';
import { MakeSection } from './make-section';
import { PartsSection } from './parts-section';
import { EXAMPLE, PlaceStore } from './place-store';
import { PreviewBuilder } from './preview/preview-builder';
import type { Parts, Preview } from './preview/preview.types';
import { PrintSettings } from './print-settings';
import { Reveal } from './reveal';
import { YourAstrolabe } from './your-astrolabe';

/** The first page: build an astrolabe for a municipality. */
@Component({
  selector: 'app-home-page',
  imports: [
    DownloadPanel,
    HeroVisual,
    MakeSection,
    PartsSection,
    PrintSettings,
    Reveal,
    YourAstrolabe,
  ],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  private readonly place = inject(PlaceStore);
  private readonly builder = inject(PreviewBuilder);

  /** The municipality to draw. The example is not a choice: it stays out of the address. */
  private readonly shown = computed(
    () => this.place.selected() ?? this.place.all().find(({ slug }) => slug === EXAMPLE),
  );
  protected readonly example = computed(() => !this.place.selected());
  /** A plain link, as the router would ignore a second visit. It keeps `?place=`. */
  protected readonly create = computed(() => {
    const slug = this.place.slug();
    return slug ? `?place=${slug}#create` : '#create';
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
