import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

import { AstrolabeView, type ExplodedStage } from './astrolabe-view';
import { framingOf, placeCallouts, type Size } from './callout-layout';
import type { Preview } from './preview/preview.types';
import { ThreeStatus } from './three-status';
import { VIEWER_LOADER } from './viewer-loader';

/** Front to back, as the layers of the 3D view. */
const NAMES = [
  { name: 'Atache', note: 'Junta tudo pelo centro' },
  { name: 'Régua', note: 'Na frente, marca a hora' },
  { name: 'Aranha', note: 'Mapa das estrelas' },
  { name: 'Corpo', note: 'Frente e verso, colados num cartão' },
  { name: 'Alidade', note: 'No verso, mede alturas com as miras' },
];

/** How far ahead of the screen the 3D code starts to load. */
const NEAR = '50% 0px';

/**
 * The parts of the astrolabe, apart along the pin, in 3D with their names. Without 3D, or with
 * nothing to draw, it takes no room: the flat drawings of the section say the same. Room already
 * taken is given back only while it is below the window, so that nothing in view jumps.
 */
@Component({
  selector: 'app-exploded-view',
  imports: [AstrolabeView],
  templateUrl: './exploded-view.html',
  styleUrl: './exploded-view.scss',
  host: { '[class.absent]': 'gone()' },
})
export class ExplodedView {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly labels = viewChildren<ElementRef<HTMLElement>>('label');
  private readonly leaders = viewChild<ElementRef<SVGSVGElement>>('leaders');

  readonly preview = input<Preview>();
  /** What the drawing is made from has failed to load: no preview is coming. */
  readonly unavailable = input(false);

  protected readonly names = NAMES;
  private readonly supported = inject(VIEWER_LOADER).supported();
  private readonly status = inject(ThreeStatus);
  private readonly failed = signal(false);
  private readonly drawable = computed(() => !!this.preview());
  /** The 3D view has drawn, so the callouts have something to point at. */
  protected readonly solid = linkedSignal({ source: this.drawable, computation: () => false });
  /** There is nothing to show here, now or soon. */
  protected readonly lost = computed(
    () =>
      !this.supported ||
      this.failed() ||
      this.unavailable() ||
      (this.status.broken() && !this.solid()),
  );
  /** No room is taken. From the start where 3D is already known not to work. */
  protected readonly gone = signal(!this.supported || this.status.broken());
  protected readonly near = signal(false);

  private canvas: Size = { width: 0, height: 0 };

  protected readonly stage: ExplodedStage = {
    framing: (width, height) => {
      this.canvas = { width, height };
      return framingOf(this.canvas, this.sizes());
    },
    place: (anchors) => this.place(anchors),
  };

  constructor() {
    let watcher: IntersectionObserver | undefined;
    afterNextRender(() => {
      if (!this.supported) return;
      if (typeof IntersectionObserver === 'undefined') {
        this.near.set(true);
        return;
      }
      watcher = new IntersectionObserver(
        (entries) => {
          if (!entries.at(-1)!.isIntersecting) return;
          watcher?.disconnect();
          this.near.set(true);
        },
        { rootMargin: NEAR },
      );
      watcher.observe(this.host.nativeElement);
    });
    inject(DestroyRef).onDestroy(() => watcher?.disconnect());
    afterRenderEffect((onCleanup) => {
      if (!this.lost()) this.gone.set(false);
      else if (!untracked(this.gone)) this.giveUpRoom(onCleanup);
    });
  }

  protected viewShown(shown: boolean): void {
    this.solid.set(shown);
    if (!shown) this.failed.set(true);
  }

  private giveUpRoom(onCleanup: (cleanup: () => void) => void): void {
    const element = this.host.nativeElement;
    const below = (): boolean => element.getBoundingClientRect().top >= window.innerHeight;
    if (below() || typeof IntersectionObserver === 'undefined') {
      this.gone.set(true);
      return;
    }
    const watcher = new IntersectionObserver((entries) => {
      if (entries.at(-1)!.isIntersecting || !below()) return;
      watcher.disconnect();
      this.gone.set(true);
    });
    watcher.observe(element);
    onCleanup(() => watcher.disconnect());
  }

  private sizes(): Size[] {
    return this.labels().map(({ nativeElement: { offsetWidth, offsetHeight } }) => ({
      width: offsetWidth,
      height: offsetHeight,
    }));
  }

  /** Writes the positions to the page directly: this runs at each frame of a movement. */
  private place(anchors: readonly { x: number; y: number }[]): void {
    const svg = this.leaders()?.nativeElement;
    if (!svg) return;
    const paths = svg.querySelectorAll('path');
    const markers = svg.querySelectorAll('circle');
    placeCallouts(this.canvas, anchors, this.sizes()).forEach(({ x, y, line }, i) => {
      this.labels()[i].nativeElement.style.transform = `translate(${x}px, ${y}px)`;
      paths[i].setAttribute('d', `M${line.from.x} ${line.from.y}L${line.to.x} ${line.to.y}`);
      markers[i].setAttribute('cx', String(line.from.x));
      markers[i].setAttribute('cy', String(line.from.y));
      // A name on the left ends at its hairline.
      this.labels()[i].nativeElement.classList.toggle('left', line.to.x < line.from.x);
    });
  }
}
