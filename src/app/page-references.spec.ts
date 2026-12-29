// Page numbers typed by hand in the texts, against the order of the pages of the PDF.

import { assemblySteps } from './astrolabe/data/instructions-text';
import { pageTexts } from './astrolabe/data/page-text';
import { pageNumber, type PageName } from './astrolabe/page-order';
import { retes } from './make-section-text';

/** Every «página N» in the strings of a value, in order. */
function references(value: unknown): number[] {
  if (typeof value === 'string') {
    return [...value.matchAll(/p[áa]ginas?\s+(\d+)/gi)].map((match) => Number(match[1]));
  }
  return value && typeof value === 'object' ? Object.values(value).flatMap(references) : [];
}

const numbers = (...names: PageName[]) => names.map(pageNumber);

describe('page numbers typed by hand', () => {
  it('send the notes of the parts to the first page of instructions', () => {
    expect(references(pageTexts('Porto'))).toEqual(numbers('assembly1', 'assembly1'));
  });

  it('send the assembly steps to the back, to the front and to the loose parts', () => {
    expect(references(assemblySteps(10))).toEqual(numbers('back', 'front', 'parts'));
  });

  it('name the pages of the two retes on the web page', () => {
    expect(references(retes())).toEqual(numbers('filmRete', 'paperRete'));
  });
});
