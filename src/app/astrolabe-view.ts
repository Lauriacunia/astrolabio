import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import type { Instrument } from './preview/instrument';
import { VIEWER_LOADER, type Viewer } from './viewer-loader';

/**
 * The 3D astrolabe, laid over the flat drawing. It loads once that drawing is on screen, and says
 * when it can take its place. If it cannot draw, it goes away and says so: the page needs nothing
 * from it.
 */
@Component({
  selector: 'app-astrolabe-view',
  template: `
    @if (!broken()) {
      <canvas
        #canvas
        [class.ready]="ready()"
        [attr.role]="ready() ? 'img' : null"
        [attr.aria-label]="ready() ? label() : null"
        [attr.aria-hidden]="ready() ? null : 'true'"
      ></canvas>
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    canvas {
      display: block;
      width: 100%;
      height: 100%;
      opacity: 0;
    }

    /* A vertical swipe still scrolls the page, and two fingers still zoom it. */
    canvas.ready {
      opacity: 1;
      pointer-events: auto;
      touch-action: pan-y pinch-zoom;
      cursor: grab;

      &:active {
        cursor: grabbing;
      }
    }
  `,
  host: { '(document:visibilitychange)': 'pageChanged()' },
})
export class AstrolabeView {
  private readonly loader = inject(VIEWER_LOADER);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  readonly instrument = input.required<Instrument>();
  /** The text alternative, the same as that of the flat drawing. */
  readonly label = input.required<string>();
  /** The flat drawing is shown, so the page is usable and the 3D code may load. */
  readonly drawn = input.required<boolean>();
  /** Whether the 3D view is now what is seen. */
  readonly shown = output<boolean>();

  protected readonly ready = signal(false);
  protected readonly broken = signal(false);
  private readonly viewer = signal<Viewer | undefined>(undefined);
  private readonly rendered = signal(false);
  private started = false;
  private destroyed = false;
  private cancelWait?: () => void;
  private observers: { disconnect(): void }[] = [];

  constructor() {
    afterNextRender(() => this.rendered.set(true));
    effect(() => {
      if (this.started || !this.drawn() || !this.rendered() || !this.loader.supported()) return;
      this.started = true;
      this.cancelWait = whenIdle(() => void this.start());
    });
    effect(() => {
      const viewer = this.viewer();
      const instrument = this.instrument();
      if (viewer) untracked(() => this.attempt(() => viewer.show(instrument)));
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.cancelWait?.();
      this.release();
    });
  }

  protected pageChanged(): void {
    this.viewer()?.setPageVisible(document.visibilityState !== 'hidden');
  }

  private async start(): Promise<void> {
    try {
      const { createViewer } = await this.loader.load();
      const canvas = this.canvas()?.nativeElement;
      if (this.destroyed || !canvas) return;
      const viewer = await createViewer({
        canvas,
        reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
        onFirstFrame: () => {
          this.ready.set(true);
          this.shown.emit(true);
        },
        onFailure: () => this.fail(),
      });
      if (this.destroyed) {
        viewer.dispose();
        return;
      }
      this.viewer.set(viewer);
      this.attempt(() => this.watch(viewer));
    } catch (error) {
      // No 3D: the flat drawing stays.
      console.warn(error);
      if (!this.destroyed) this.fail();
    }
  }

  /** Tells the viewer its size and whether it can be seen. */
  private watch(viewer: Viewer): void {
    const element = this.host.nativeElement;
    const resize = (): void =>
      this.attempt(() =>
        viewer.resize(element.clientWidth, element.clientHeight, window.devicePixelRatio),
      );
    this.pageChanged();
    if (typeof ResizeObserver === 'undefined') resize();
    else {
      const sizes = new ResizeObserver(resize);
      sizes.observe(element);
      this.observers.push(sizes);
    }
    if (typeof IntersectionObserver === 'undefined') viewer.setOnScreen(true);
    else {
      const sight = new IntersectionObserver((entries) =>
        viewer.setOnScreen(entries.at(-1)!.isIntersecting),
      );
      sight.observe(element);
      this.observers.push(sight);
    }
  }

  private attempt(work: () => void): void {
    try {
      work();
    } catch (error) {
      console.warn(error);
      this.fail();
    }
  }

  private fail(): void {
    this.release();
    this.ready.set(false);
    this.broken.set(true);
    this.shown.emit(false);
  }

  private release(): void {
    this.observers.forEach((observer) => observer.disconnect());
    this.observers = [];
    this.viewer()?.dispose();
    this.viewer.set(undefined);
  }
}

/** Runs `work` when the browser has nothing better to do. Returns how to call it off. */
function whenIdle(work: () => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const handle = requestIdleCallback(work, { timeout: 2000 });
    return () => cancelIdleCallback(handle);
  }
  const handle = setTimeout(work, 200);
  return () => clearTimeout(handle);
}
