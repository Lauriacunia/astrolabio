import { DOCUMENT, Service, inject } from '@angular/core';

import type { Municipality } from './astrolabe/data/types';

const FONT_FOLDER = 'fonts/archivo/';

/** Time for the page to show that the PDF is being made: making it blocks the browser. */
const PAINT_DELAY = 50;

/** Makes the PDF in the browser and saves it. */
@Service()
export class PdfDownload {
  private readonly document = inject(DOCUMENT);

  /** Loads the PDF code, the fonts and the stored drawings the first time it is called. */
  async create(municipality: Municipality): Promise<Blob> {
    const [{ createPdf }, regular, semiBold] = await Promise.all([
      import('./pdf/create-pdf'),
      this.font('Archivo-Regular.ttf'),
      this.font('Archivo-SemiBold.ttf'),
    ]);
    await new Promise((resolve) => setTimeout(resolve, PAINT_DELAY));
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
  private async font(file: string): Promise<string> {
    const response = await fetch(new URL(FONT_FOLDER + file, this.document.baseURI));
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }
}
