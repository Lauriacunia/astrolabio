import { DestroyRef, Directive, ElementRef, Service, afterNextRender, inject } from '@angular/core';

const WAITING = 'data-waiting';

/** One observer for all that waits to be seen. */
@Service()
export class RevealObserver {
  private observer?: IntersectionObserver;

  /** Returns how to stop watching. */
  watch(element: Element): () => void {
    if (typeof IntersectionObserver === 'undefined') return () => undefined;
    this.observer ??= new IntersectionObserver((entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          target.removeAttribute(WAITING);
          observer.unobserve(target);
        } else target.setAttribute(WAITING, '');
      }
    });
    this.observer.observe(element);
    return () => this.observer?.unobserve(element);
  }
}

/**
 * Marks its element while it has not come into view, so that the styles can draw it when it does,
 * once. Nothing is marked until the observer has said that it is out of view: without it, all is
 * simply there.
 */
@Directive({ selector: '[appReveal]' })
export class Reveal {
  constructor() {
    const element = inject<ElementRef<Element>>(ElementRef).nativeElement;
    const observer = inject(RevealObserver);
    let stop: (() => void) | undefined;
    afterNextRender(() => (stop = observer.watch(element)));
    inject(DestroyRef).onDestroy(() => stop?.());
  }
}
