import { ApplicationRef, DOCUMENT, DestroyRef, inject } from '@angular/core';
import { Router, Scroll } from '@angular/router';
import { filter, take } from 'rxjs';

const KEY = 'scroll';

/** What a reader does to scroll, or before scrolling. */
const ACTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/** The address and the place kept, or nothing. An error here would stop the whole site. */
function saved(window: Window): [string?, number?] {
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) ?? '[]') as [string?, number?];
  } catch {
    return [];
  }
}

/**
 * The router restores the scroll on going back and forward, and for that stops the browser from
 * doing it, so that a reload would start at the top. This keeps the place when the document is left
 * and returns to it when the same address is loaded again.
 */
export function restoreScrollOnReload(): void {
  const window = inject(DOCUMENT).defaultView!;
  const router = inject(Router);
  const app = inject(ApplicationRef);

  const save = () => {
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify([window.location.href, window.scrollY]));
    } catch {
      // Site data is blocked: a reload starts at the top.
    }
  };
  window.addEventListener('pagehide', save);
  inject(DestroyRef).onDestroy(() => window.removeEventListener('pagehide', save));

  const [entry] = (window.performance.getEntriesByType?.('navigation') ??
    []) as PerformanceNavigationTiming[];
  if (entry?.type !== 'reload' && entry?.type !== 'back_forward') return;
  const [address, top] = saved(window);
  if (address !== window.location.href || !top) return;

  // With a fragment the router leaves the page at a heading, so the position does not tell
  // whether the reader has moved: what they do does.
  let acted = false;
  const listening = new AbortController();
  for (const type of ACTS) {
    window.addEventListener(type, () => (acted = true), {
      capture: true,
      passive: true,
      signal: listening.signal,
    });
  }
  inject(DestroyRef).onDestroy(() => listening.abort());

  // After the router's own scroll to the top, and once what was loading is on the page.
  router.events
    .pipe(
      filter((event) => event instanceof Scroll),
      take(1),
    )
    .subscribe(() => {
      void app.whenStable().then(() => {
        listening.abort();
        // Not if the reader has moved in the meantime.
        const moved = window.location.hash ? acted : window.scrollY !== 0;
        if (!moved) window.scrollTo({ top, behavior: 'instant' });
      });
    });
}
