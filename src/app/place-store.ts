import { Service, computed, effect, inject, resource, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { loadMunicipalities } from './astrolabe/load-municipalities';

/** Shown, and named as an example, until a municipality is chosen. */
export const EXAMPLE = 'porto';

/** The municipalities and the one that was chosen, shared by the parts of the page. */
@Service({ autoProvided: false })
export class PlaceStore {
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);

  readonly municipalities = resource({ loader: loadMunicipalities });
  readonly all = computed(() =>
    this.municipalities.hasValue() ? this.municipalities.value() : [],
  );

  /** The municipality named by `?place=`, which is the only record of the choice. */
  readonly selected = computed(() => {
    const slug = this.params()?.get('place')?.toLowerCase();
    return this.all().find((municipality) => municipality.slug === slug);
  });

  /**
   * The slug for links to other pages. Until the list has loaded, or if it failed, the address is
   * all there is to go by.
   */
  readonly slug = computed(
    () =>
      this.selected()?.slug ??
      (this.municipalities.hasValue() ? null : (this.params()?.get('place') ?? null)),
  );

  constructor() {
    // Writes the address as the slug is spelt, when `?place=` differs only in upper or lower case.
    effect(() => {
      const slug = this.selected()?.slug;
      if (slug && slug !== this.params()?.get('place')) untracked(() => this.choose(slug));
    });
  }

  choose(slug: string): void {
    void this.router.navigate([], {
      queryParams: { place: slug || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      // The reader stays where they are.
      scroll: 'manual',
    });
  }
}
