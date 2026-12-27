import { TestBed } from '@angular/core/testing';

import regularFile from '../../public/fonts/archivo/Archivo-Regular.ttf' with { loader: 'binary' };
import semiBoldFile from '../../public/fonts/archivo/Archivo-SemiBold.ttf' with {
  loader: 'binary',
};
import data from './astrolabe/data/municipalities.json';
import type { Municipality } from './astrolabe/data/types';
import { PdfDownload } from './pdf-download';
import { readFont, readPdf } from './pdf/testing';

const porto = (data as Municipality[]).find((m) => m.slug === 'porto')!;

describe('PdfDownload', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('makes a PDF with the fonts served by the app, and a SemiBold title', async () => {
    const fetch = vi
      .fn()
      .mockImplementation(
        async (url: URL) =>
          new Response(url.pathname.endsWith('SemiBold.ttf') ? semiBoldFile : regularFile),
      );
    vi.stubGlobal('fetch', fetch);

    const file = await TestBed.inject(PdfDownload).create(porto);

    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      new URL('fonts/archivo/Archivo-Regular.ttf', document.baseURI).href,
      new URL('fonts/archivo/Archivo-SemiBold.ttf', document.baseURI).href,
    ]);
    expect(file.type).toBe('application/pdf');
    expect(file.size).toBeGreaterThan(50_000);

    const { pages } = await readPdf(await file.arrayBuffer());
    const title = pages
      .flatMap((page) => page.paints)
      .flatMap((paint) => (paint.kind === 'text' ? [paint] : []))
      .find((paint) => paint.text === 'Astrolábio (Porto): frente')!;
    expect(title.font.boundingBox).toEqual(readFont(semiBoldFile).boundingBox);
    expect(title.font.boundingBox).not.toEqual(readFont(regularFile).boundingBox);
  }, 30_000);

  it('fails when a font cannot be fetched', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => new Response('', { status: 404 })),
    );

    await expect(TestBed.inject(PdfDownload).create(porto)).rejects.toThrow('HTTP 404');
  });

  const serve = (body: () => BodyInit) =>
    vi.fn().mockImplementation(async () => new Response(body()));

  it.each([
    ['an HTML page', '<!doctype html><html><body>Not found</body></html>'],
    ['an empty body', ''],
    ['a cut-off file', regularFile.slice(0, 40_000)],
  ])(
    'fails, rather than making a PDF, when a font answers 200 with %s',
    async (_, body) => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      vi.spyOn(console, 'log').mockImplementation(() => undefined);
      vi.stubGlobal(
        'fetch',
        serve(() => body),
      );

      await expect(TestBed.inject(PdfDownload).create(porto)).rejects.toThrow();
    },
    30_000,
  );

  it('makes the PDF on a second try, after the connection fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const service = TestBed.inject(PdfDownload);
    await expect(service.create(porto)).rejects.toThrow('Failed to fetch');
    vi.stubGlobal(
      'fetch',
      serve(() => regularFile),
    );

    const file = await service.create(porto);

    expect((await file.text()).startsWith('%PDF-')).toBe(true);
  }, 30_000);

  // An error on a page must reach the page of the app at once, not after the 30 seconds.
  it.each([
    ['a character without a glyph', 'Porto \u2648', /No width|no glyph/],
    ['a name that fits on no line', 'Porto'.repeat(60), /wider than|do not fit/],
  ])(
    'fails at once, saying why, on %s',
    async (_, name, reason) => {
      vi.stubGlobal(
        'fetch',
        serve(() => regularFile),
      );

      await expect(TestBed.inject(PdfDownload).create({ ...porto, name })).rejects.toThrow(reason);
    },
    10_000,
  );

  it('releases the address of each saved file, a minute later and not before', () => {
    vi.useFakeTimers();
    let made = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${++made}`);
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const service = TestBed.inject(PdfDownload);

    service.save(new Blob(), 'a.pdf');
    service.save(new Blob(), 'b.pdf');
    vi.advanceTimersByTime(59_999);
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(revoke.mock.calls).toEqual([['blob:1'], ['blob:2']]);
  });

  it('gives up on a font after 30 seconds, cancelling its requests', async () => {
    const limit = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(
          (_url, { signal }: RequestInit) =>
            new Promise((_, reject) =>
              signal!.addEventListener('abort', () => reject(signal!.reason)),
            ),
        ),
    );

    const made = TestBed.inject(PdfDownload).create(porto);
    limit.abort(new DOMException('The operation timed out.', 'TimeoutError'));

    await expect(made).rejects.toThrow('timed out');
    expect(timeout.mock.calls).toEqual([[30_000]]);
  });

  // Stands for any step that takes no signal, such as an import: those cannot be replaced here.
  it('gives up after 30 seconds even on a step that does not listen', async () => {
    const limit = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => undefined)),
    );

    const made = TestBed.inject(PdfDownload).create(porto);
    limit.abort(new DOMException('The operation timed out.', 'TimeoutError'));

    await expect(made).rejects.toThrow('timed out');
  });

  it('saves a file under the given name', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf');
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push(`${this.download} ${this.href}`);
    });

    TestBed.inject(PdfDownload).save(new Blob(), 'astrolabio-porto.pdf');

    expect(saved).toEqual(['astrolabio-porto.pdf blob:pdf']);
  });
});
