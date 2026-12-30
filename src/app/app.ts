import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { BrandMark } from './brand-mark';
import { PlaceStore } from './place-store';
import { SiteFooter } from './site-footer';

const pathOf = (url: string): string => url.split(/[?#]/)[0];

/** What the pages share: the header, the footer and the chosen municipality. */
@Component({
  selector: 'app-root',
  imports: [BrandMark, RouterLink, RouterOutlet, SiteFooter],
  providers: [PlaceStore],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  private readonly place = inject(PlaceStore);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => pathOf(event.urlAfterRedirects)),
    ),
    { initialValue: pathOf(this.router.url) },
  );
  protected readonly onHome = computed(() => this.path() === '/');
  protected readonly onLearn = computed(() => this.path().startsWith('/aprender'));
  /** The code of the lessons is on its way. */
  protected readonly opening = computed(
    () =>
      !this.onLearn() &&
      !!this.router.currentNavigation()?.extractedUrl.toString().startsWith('/aprender'),
  );

  /** `?place=`, carried from one page to the other. */
  protected readonly query = computed(() => ({ place: this.place.slug() }));
  /** The top of the first page. The base address is `/`, so a bare `#top` would drop `?place=`. */
  protected readonly top = computed(() => {
    const slug = this.place.slug();
    return slug ? `?place=${slug}#top` : '#top';
  });

  constructor() {
    const injector = inject(Injector);
    let shown = this.router.navigated ? pathOf(this.router.url) : undefined;
    // On moving to another page, the focus goes to its title, or to the heading linked to, which a
    // screen reader then says.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(({ urlAfterRedirects }) => {
        const before = shown;
        shown = pathOf(urlAfterRedirects);
        if (before === undefined || before === shown) return;
        const { fragment } = this.router.parseUrl(urlAfterRedirects);
        afterNextRender(() => this.titleOf(fragment)?.focus({ preventScroll: true }), { injector });
      });
  }

  /** The heading that the address points to, or else the title of the page. */
  private titleOf(fragment: string | null): HTMLElement | null {
    const headings = [...this.main().nativeElement.querySelectorAll<HTMLElement>('[tabindex]')];
    return (
      headings.find(({ id }) => id === fragment) ??
      this.main().nativeElement.querySelector<HTMLElement>('h1')
    );
  }
}
