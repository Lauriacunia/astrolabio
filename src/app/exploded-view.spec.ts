import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExplodedView } from './exploded-view';
import { ThreeStatus } from './three-status';
import type { Preview } from './preview/preview.types';
import type { CreateViewerOptions } from './scene3d/create-viewer';
import { VIEWER_LOADER, type ViewerLoader } from './viewer-loader';

const preview = (name: string): Preview =>
  ({ municipality: { name }, instrument: {} }) as unknown as Preview;

interface Watcher {
  callback: (entries: Partial<IntersectionObserverEntry>[]) => void;
  options?: IntersectionObserverInit;
  disconnect: ReturnType<typeof vi.fn>;
}

describe('ExplodedView', () => {
  let fixture: ComponentFixture<ExplodedView>;
  let page: HTMLElement;
  let options: CreateViewerOptions | undefined;
  let watchers: Watcher[];
  const viewer = {
    show: vi.fn(),
    resize: vi.fn(),
    separate: vi.fn(),
    setOnScreen: vi.fn(),
    setPageVisible: vi.fn(),
    dispose: vi.fn(),
  };
  const createViewer = vi.fn(async (given: CreateViewerOptions) => {
    options = given;
    return viewer;
  });
  const loader = {
    supported: vi.fn(() => true),
    load: vi.fn<ViewerLoader['load']>(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    options = undefined;
    watchers = [];
    loader.supported.mockReturnValue(true);
    loader.load.mockResolvedValue({ createViewer });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        readonly disconnect = vi.fn();
        constructor(callback: Watcher['callback'], options?: IntersectionObserverInit) {
          watchers.push({ callback, options, disconnect: this.disconnect });
        }
        observe(): void {
          return;
        }
      },
    );
    TestBed.configureTestingModule({ providers: [{ provide: VIEWER_LOADER, useValue: loader }] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 260));
    await fixture.whenStable();
  }

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(ExplodedView);
    fixture.componentRef.setInput('preview', preview('Porto'));
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  async function approach(): Promise<void> {
    watchers[0].callback([{ isIntersecting: true }]);
    await settle();
  }

  /** Where the view is in the window: jsdom has no layout. */
  const placeAt = (top: number) =>
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
  const names = () => page.querySelector('ul');
  const collapsed = () => page.classList.contains('absent') && !page.children.length;

  async function set(input: 'preview' | 'unavailable', value: unknown): Promise<void> {
    fixture.componentRef.setInput(input, value);
    await fixture.whenStable();
  }

  async function firstFrame(): Promise<void> {
    options!.onFirstFrame();
    await fixture.whenStable();
  }

  const texts = (selector: string) =>
    [...page.querySelectorAll(selector)].map((e) => e.textContent!.trim());

  it('names the parts once each, front to back, in real text', async () => {
    await open();

    expect(texts('li .name')).toEqual(['Atache', 'Régua', 'Aranha', 'Frente e verso', 'Alidade']);
    expect(texts('li .note')[0]).toBe('Junta tudo pelo centro');
    expect(page.querySelector('.leaders')!.getAttribute('aria-hidden')).toBe('true');
    expect(page.querySelector('h2, h3, h4')).toBeNull();
  });

  it('loads the 3D code only when the section is near', async () => {
    await open();
    await settle();
    expect(loader.load).not.toHaveBeenCalled();
    expect(watchers[0].options!.rootMargin).toBe('50% 0px');

    await approach();

    expect(loader.load).toHaveBeenCalledTimes(1);
    expect(options!.exploded).toBeDefined();
    expect(watchers[0].disconnect).toHaveBeenCalled();
  });

  it('opens only once the view is well on screen, and says when it is not', async () => {
    await open();
    await approach();
    const sight = watchers[1];

    const entry = (intersectionRatio: number) => ({
      isIntersecting: true,
      intersectionRatio,
      intersectionRect: { height: intersectionRatio * 600 } as DOMRectReadOnly,
      rootBounds: { height: 800 } as DOMRectReadOnly,
    });

    sight.callback([entry(0.2)]);
    expect(viewer.separate).not.toHaveBeenCalled();
    expect(viewer.setOnScreen).toHaveBeenLastCalledWith(true);

    sight.callback([entry(0.5)]);
    expect(viewer.separate).toHaveBeenCalledTimes(1);

    sight.callback([{ isIntersecting: false, intersectionRatio: 0 }]);
    expect(viewer.setOnScreen).toHaveBeenLastCalledWith(false);
  });

  it('gives the canvas a text alternative that names the municipality', async () => {
    await open();
    await approach();
    options!.onFirstFrame();
    await fixture.whenStable();

    const canvas = page.querySelector('canvas')!;
    expect(canvas.getAttribute('role')).toBe('img');
    expect(canvas.getAttribute('aria-label')).toContain('Vista explodida do astrolábio (Porto)');
    expect(page.querySelector('.stage')!.classList).toContain('solid');
  });

  it('moves the names and their lines with the anchors, without change detection', async () => {
    await open();
    await approach();

    options!.exploded!.onAnchors([0, 1, 2, 3, 4].map((i) => ({ x: 10 * i, y: 100 })));

    const first = page.querySelector<HTMLElement>('li')!;
    expect(first.style.transform).toMatch(/^translate\(.+px, .+px\)$/);
    expect(page.querySelectorAll('path')[4].getAttribute('d')).toMatch(/^M40 100L/);
    expect(page.querySelectorAll('rect')[4].getAttribute('x')).toBe('36.5');
  });

  it('passes the framing for its canvas to the viewer', async () => {
    await open();
    await approach();

    expect(viewer.resize).toHaveBeenCalledTimes(1);
    const framing = viewer.resize.mock.calls[0][3];
    expect(framing.sides).toHaveLength(5);
    expect(framing.rest).toEqual({ yaw: expect.any(Number), pitch: expect.any(Number) });
    expect(framing.insets).toEqual(expect.objectContaining({ right: expect.any(Number) }));
  });

  it('opens in a window too short to show much of it, once it fills half of it', async () => {
    await open();
    await approach();
    const see = (height: number) =>
      watchers[1].callback([
        {
          isIntersecting: true,
          intersectionRatio: height / 480,
          intersectionRect: { height } as DOMRectReadOnly,
          rootBounds: { height: 180 } as DOMRectReadOnly,
        },
      ]);

    see(72);
    expect(viewer.separate).not.toHaveBeenCalled();
    see(96);
    expect(viewer.separate).toHaveBeenCalledTimes(1);
    expect(watchers[1].options!.threshold).toContain(0.2);
  });

  it('takes no room without WebGL, and loads nothing', async () => {
    loader.supported.mockReturnValue(false);
    await open();

    expect(collapsed()).toBe(true);
    expect(watchers).toHaveLength(0);
  });

  it('takes no room at all once another 3D view has failed', async () => {
    TestBed.inject(ThreeStatus).fail();
    await open();

    expect(collapsed()).toBe(true);
  });

  it('keeps its names to itself while there is nothing drawn', async () => {
    await open();
    await set('preview', undefined);

    expect(names()!.getAttribute('aria-hidden')).toBe('true');
    expect(page.querySelector('.stage')!.classList).not.toContain('solid');
    expect(collapsed()).toBe(false);
  });

  it('collapses when no preview is coming, and returns when one does', async () => {
    await open();
    await set('preview', undefined);
    placeAt(2000);

    await set('unavailable', true);
    expect(collapsed()).toBe(true);

    await set('unavailable', false);
    await set('preview', preview('Porto'));
    expect(names()).not.toBeNull();
  });

  it('forgets that it was drawn when the preview goes away', async () => {
    await open();
    await approach();
    await firstFrame();
    expect(names()!.hasAttribute('aria-hidden')).toBe(false);

    await set('preview', undefined);
    expect(viewer.dispose).toHaveBeenCalledTimes(1);
    expect(names()!.getAttribute('aria-hidden')).toBe('true');
    expect(page.querySelector('.stage')!.classList).not.toContain('solid');
  });

  it.each([
    ['the chunk does not load', () => loader.load.mockRejectedValue(new Error('offline'))],
    ['the viewer cannot be made', () => createViewer.mockRejectedValueOnce(new Error('no GL'))],
  ])('disappears when %s below the window', async (_, break_) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    break_();
    await open();
    placeAt(2000);
    await approach();

    expect(collapsed()).toBe(true);
  });

  it('keeps its room, empty, when the context is lost in view, until it is below', async () => {
    await open();
    await approach();
    await firstFrame();
    const rect = placeAt(100);

    options!.onFailure();
    await fixture.whenStable();

    expect(viewer.dispose).toHaveBeenCalledTimes(1);
    expect(page.querySelector('.stage')!.children).toHaveLength(0);
    const watcher = watchers.at(-1)!;

    // Scrolled past: what is below would jump.
    rect.mockReturnValue({ top: -900 } as DOMRect);
    watcher.callback([{ isIntersecting: false }]);
    await fixture.whenStable();
    expect(page.querySelector('.stage')).not.toBeNull();

    rect.mockReturnValue({ top: 2000 } as DOMRect);
    watcher.callback([{ isIntersecting: false }]);
    await fixture.whenStable();
    expect(collapsed()).toBe(true);
  });

  it('frees the viewer and stops watching with the page', async () => {
    await open();
    await approach();

    fixture.destroy();

    expect(viewer.dispose).toHaveBeenCalledTimes(1);
    expect(watchers[1].disconnect).toHaveBeenCalled();
  });
});
