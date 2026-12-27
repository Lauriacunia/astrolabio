import { TestBed } from '@angular/core/testing';

import regularFile from '../../public/fonts/archivo/Archivo-Regular.ttf' with { loader: 'binary' };
import data from './astrolabe/data/municipalities.json';
import type { Municipality } from './astrolabe/data/types';
import { PdfDownload } from './pdf-download';

const porto = (data as Municipality[]).find((m) => m.slug === 'porto')!;

describe('PdfDownload', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('makes a PDF with the fonts served by the app', async () => {
    // The regular file stands in for both weights.
    const fetch = vi.fn().mockImplementation(async () => new Response(regularFile));
    vi.stubGlobal('fetch', fetch);

    const file = await TestBed.inject(PdfDownload).create(porto);

    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      new URL('fonts/archivo/Archivo-Regular.ttf', document.baseURI).href,
      new URL('fonts/archivo/Archivo-SemiBold.ttf', document.baseURI).href,
    ]);
    expect(file.type).toBe('application/pdf');
    expect(file.size).toBeGreaterThan(50_000);
  }, 30_000);

  it('fails when a font cannot be fetched', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => new Response('', { status: 404 })),
    );

    await expect(TestBed.inject(PdfDownload).create(porto)).rejects.toThrow('HTTP 404');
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
