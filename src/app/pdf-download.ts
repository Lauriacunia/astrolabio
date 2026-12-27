import { DOCUMENT, Service, inject } from '@angular/core';

import type { Municipality } from './astrolabe/data/types';

const FONT_FOLDER = 'fonts/archivo/';

/** Making the PDF fails if it takes longer, so that the page can offer to try again. */
const TIMEOUT = 30_000;

/** Time for the page to show that the PDF is being made: making it blocks the browser. */
const PAINT_DELAY = 50;

/** Makes the PDF in the browser and saves it. */
@Service()
export class PdfDownload {
  private readonly document = inject(DOCUMENT);

  /** Loads the PDF code, the fonts and the stored drawings the first time it is called. */
  create(municipality: Municipality): Promise<Blob> {
    // One limit for everything, the imports included: they take no signal of their own.
    const limit = AbortSignal.timeout(TIMEOUT);
    const expired = new Promise<never>((_, reject) =>
      limit.addEventListener('abort', () => reject(limit.reason)),
    );
    return Promise.race([this.make(municipality, limit), expired]);
  }

  private async make(municipality: Municipality, limit: AbortSignal): Promise<Blob> {
    const [{ createPdf }, regular, semiBold] = await Promise.all([
      import('./pdf/create-pdf'),
      this.font('Archivo-Regular.ttf', limit),
      this.font('Archivo-SemiBold.ttf', limit),
    ]);
    await new Promise((resolve) => setTimeout(resolve, PAINT_DELAY));
    // Making the PDF blocks the browser: not worth it once the page has given up.
    limit.throwIfAborted();
    const data = await createPdf(municipality, { regular, semiBold });
    return new Blob([data], { type: 'application/pdf' });
  }

  save(file: Blob, name: string): void {
    const link = this.document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    // Not at once: some browsers read the address after the click returns.
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }

  /** A font file in base64, as jsPDF takes it. */
  private async font(file: string, signal: AbortSignal): Promise<string> {
    // The signal also covers reading the body.
    const response = await fetch(new URL(FONT_FOLDER + file, this.document.baseURI), { signal });
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }
}
