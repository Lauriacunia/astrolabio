import { ApplicationRef, Component, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { restoreScrollOnReload } from './restore-scroll';

/** Done once the app is made, and before the router has scrolled. */
let onStart: () => void = () => undefined;

@Component({ selector: 'app-restore-host', template: '' })
class Host {
  constructor() {
    onStart();
  }
}

describe('restoreScrollOnReload', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

  let app: ApplicationRef | undefined;

  // A real start, as only then does the router scroll, to the top, on the first page shown.
  async function load(type: string): Promise<void> {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { type } as unknown as PerformanceEntry,
    ]);
    document.body.append(document.createElement('app-restore-host'));
    app = await bootstrapApplication(Host, {
      providers: [
        provideRouter(
          [{ path: '**', children: [] }],
          withInMemoryScrolling({
            scrollPositionRestoration: 'enabled',
            anchorScrolling: 'enabled',
          }),
        ),
        provideAppInitializer(restoreScrollOnReload),
      ],
    });
    await app.whenStable();
    await settle();
  }

  const scrolled = () => vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

  afterEach(() => {
    app?.destroy();
    app = undefined;
    document.querySelector('app-restore-host')?.remove();
    sessionStorage.clear();
    onStart = () => undefined;
    history.replaceState(null, '', '/');
    vi.restoreAllMocks();
  });

  it('keeps the place when the page is left', async () => {
    await load('navigate');
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(640);

    window.dispatchEvent(new Event('pagehide'));

    expect(sessionStorage.getItem('scroll')).toContain('640');
  });

  it.each(['reload', 'back_forward'])('returns to it after a %s', async (type) => {
    sessionStorage.setItem('scroll', JSON.stringify([location.href, 640]));
    const scrollTo = scrolled();

    await load(type);

    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ top: 640 }));
  });

  it.each([
    ['a new visit', 'navigate', location.href],
    ['another address', 'reload', 'http://localhost/other'],
  ])('does not move on %s', async (_, type, address) => {
    sessionStorage.setItem('scroll', JSON.stringify([address, 640]));
    const scrollTo = scrolled();

    await load(type);

    expect(scrollTo).not.toHaveBeenCalledWith(expect.objectContaining({ top: 640 }));
  });

  describe('with a fragment', () => {
    // Where the router's own scroll to the heading leaves the page.
    const atHeading = () => vi.spyOn(window, 'scrollY', 'get').mockReturnValue(900);
    const kept = () => {
      history.replaceState(null, '', '/#outside');
      sessionStorage.setItem('scroll', JSON.stringify([location.href, 640]));
    };

    it.each(['reload', 'back_forward'])('returns to the place after a %s', async (type) => {
      kept();
      atHeading();
      const scrollTo = scrolled();

      await load(type);

      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ top: 640 }));
    });

    it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])(
      'does not move a reader who has started to scroll (%s)',
      async (event) => {
        kept();
        atHeading();
        const scrollTo = scrolled();
        onStart = () => window.dispatchEvent(new Event(event));

        await load('reload');

        expect(scrollTo).not.toHaveBeenCalledWith(expect.objectContaining({ top: 640 }));
      },
    );

    it('stays at the heading on a new visit', async () => {
      kept();
      atHeading();
      const scrollTo = scrolled();

      await load('navigate');

      expect(scrollTo).not.toHaveBeenCalledWith(expect.objectContaining({ top: 640 }));
    });
  });

  it('still starts the site when the browser blocks site data', async () => {
    const blocked = vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    await expect(load('reload')).resolves.toBeUndefined();
    expect(blocked).toHaveBeenCalled();
    blocked.mockRestore();
  });
});
