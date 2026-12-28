import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeroVisual } from './hero-visual';
import type { Instrument } from './preview/instrument';
import type { Preview } from './preview/preview.types';
import type { CreateViewerOptions } from './scene3d/create-viewer';
import { VIEWER_LOADER, type ViewerLoader } from './viewer-loader';

const preview = (name: string): Preview =>
  ({
    municipality: { name },
    assembled: { url: 'data:image/svg+xml,', width: 192, height: 222 },
    instrument: { front: { name } } as unknown as Instrument,
    latitude: '',
    plateRadius: '',
  }) as unknown as Preview;

describe('3D view over the flat drawing', () => {
  let fixture: ComponentFixture<HeroVisual>;
  let page: HTMLElement;
  let options: CreateViewerOptions | undefined;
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
    loader.supported.mockReturnValue(true);
    loader.load.mockResolvedValue({ createViewer });
    TestBed.configureTestingModule({ providers: [{ provide: VIEWER_LOADER, useValue: loader }] });
  });

  afterEach(() => vi.restoreAllMocks());

  /** Long enough for the wait for an idle browser, which jsdom answers with a timer. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 260));
    await fixture.whenStable();
  }

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(HeroVisual);
    fixture.componentRef.setInput('preview', preview('Porto'));
    fixture.componentRef.setInput('example', true);
    fixture.componentRef.setInput('failed', false);
    fixture.componentRef.setInput('updating', false);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  const image = () => page.querySelector('img')!;
  const canvas = () => page.querySelector('canvas');

  async function drawn(): Promise<void> {
    image().dispatchEvent(new Event('load'));
    await fixture.whenStable();
    await settle();
  }

  async function firstFrame(): Promise<void> {
    options!.onFirstFrame();
    await fixture.whenStable();
  }

  const expectFlat = () => {
    expect(image().classList).not.toContain('replaced');
    expect(canvas()).toBeNull();
  };

  it('loads nothing until the flat drawing is shown', async () => {
    await open();
    await settle();

    expect(loader.load).not.toHaveBeenCalled();

    await drawn();
    expect(loader.load).toHaveBeenCalledTimes(1);
  });

  it('takes the place of the drawing only at the first frame, with its text', async () => {
    await open();
    await drawn();

    expect(image().classList).not.toContain('replaced');
    expect(canvas()!.getAttribute('aria-hidden')).toBe('true');
    expect(viewer.show).toHaveBeenCalledTimes(1);

    await firstFrame();

    expect(image().classList).toContain('replaced');
    expect(canvas()!.getAttribute('role')).toBe('img');
    expect(canvas()!.getAttribute('aria-label')).toBe(image().alt);
    expect(canvas()!.hasAttribute('tabindex')).toBe(false);
  });

  it('shows the municipality now chosen, and keeps the same viewer', async () => {
    await open();
    await drawn();
    const next = preview('Évora');

    fixture.componentRef.setInput('preview', next);
    await fixture.whenStable();

    expect(viewer.show).toHaveBeenLastCalledWith(next.instrument);
    expect(createViewer).toHaveBeenCalledTimes(1);
  });

  it('shows only the last choice when the 3D code arrives late', async () => {
    let arrive!: (module: Awaited<ReturnType<ViewerLoader['load']>>) => void;
    loader.load.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    await open();
    image().dispatchEvent(new Event('load'));
    await new Promise((resolve) => setTimeout(resolve, 260));
    const last = preview('Évora');
    fixture.componentRef.setInput('preview', last);

    arrive({ createViewer });
    await settle();

    expect(viewer.show).toHaveBeenCalledExactlyOnceWith(last.instrument);
  });

  it('does not load the code without WebGL', async () => {
    loader.supported.mockReturnValue(false);
    await open();
    await drawn();

    expect(loader.load).not.toHaveBeenCalled();
    expect(image().classList).not.toContain('replaced');
  });

  it.each([
    ['the chunk does not load', () => loader.load.mockRejectedValue(new Error('offline'))],
    ['the viewer cannot be made', () => createViewer.mockRejectedValueOnce(new Error('no GL'))],
    [
      'the scene cannot be built',
      () =>
        viewer.show.mockImplementationOnce(() => {
          throw new Error('broken');
        }),
    ],
  ])('keeps the flat drawing when %s', async (_, break_) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    break_();
    await open();
    await drawn();

    expectFlat();
  });

  it('goes back to the drawing for good when the context is lost', async () => {
    await open();
    await drawn();
    await firstFrame();

    options!.onFailure();
    await fixture.whenStable();
    fixture.componentRef.setInput('preview', preview('Évora'));
    await settle();

    expectFlat();
    expect(viewer.dispose).toHaveBeenCalledTimes(1);
    expect(loader.load).toHaveBeenCalledTimes(1);
  });

  it('passes on the preference for reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await open();
    await drawn();

    expect(options!.reducedMotion).toBe(true);
    vi.unstubAllGlobals();
  });

  it('says when the tab is hidden', async () => {
    await open();
    await drawn();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

    document.dispatchEvent(new Event('visibilitychange'));

    expect(viewer.setPageVisible).toHaveBeenLastCalledWith(false);
  });

  it('disposes of the viewer with the page', async () => {
    await open();
    await drawn();

    fixture.destroy();

    expect(viewer.dispose).toHaveBeenCalledTimes(1);
  });

  it('disposes of a viewer that is ready after the page is gone', async () => {
    let finish!: () => void;
    createViewer.mockImplementationOnce(
      () => new Promise((resolve) => (finish = () => resolve(viewer))),
    );
    await open();
    await drawn();

    fixture.destroy();
    finish();
    await new Promise((resolve) => setTimeout(resolve));

    expect(viewer.dispose).toHaveBeenCalledTimes(1);
  });
});
