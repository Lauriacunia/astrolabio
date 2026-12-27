// The PDF of one municipality. The page loads this module only when the PDF is asked for, and
// scripts/generate-pdf.mjs runs the same code in Node.

import { pdfDetails } from '../astrolabe/data/page-text';
import { loadRetes } from '../astrolabe/load-retes';
import { buildPages, type Place } from '../astrolabe/pages';
import { renderPdf, type PdfFonts } from './render-pdf';

export async function createPdf(place: Place, fonts: PdfFonts): Promise<ArrayBuffer> {
  const pages = buildPages(place, await loadRetes());
  return renderPdf(pages, { fonts, details: pdfDetails(place.name) });
}
