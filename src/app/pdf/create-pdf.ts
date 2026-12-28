// The PDF of one municipality. The page loads this module only when the PDF is asked for, and
// scripts/generate-pdf.mjs runs the same code in Node.

import { pdfDetails, titlePlace } from '../astrolabe/data/page-text';
import type { Municipality } from '../astrolabe/data/types';
import { loadMunicipalities } from '../astrolabe/load-municipalities';
import { loadRetes } from '../astrolabe/load-retes';
import { COVER_PAGES } from '../astrolabe/page-order';
import { buildPages, type Place } from '../astrolabe/pages';
import { renderPdf, type PdfFonts } from './render-pdf';

export async function createPdf(
  place: Place & Pick<Municipality, 'districtOrIsland'>,
  fonts: PdfFonts,
): Promise<ArrayBuffer> {
  const [municipalities, retes] = await Promise.all([loadMunicipalities(), loadRetes()]);
  const titleName = titlePlace(place, municipalities);
  const pages = buildPages(place, retes, titleName);
  return renderPdf(Object.values(pages), {
    fonts,
    details: pdfDetails(titleName),
    unnumberedPages: COVER_PAGES,
  });
}
