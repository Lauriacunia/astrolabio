import type { Municipality } from './astrolabe/data/types';

const collator = new Intl.Collator('pt-PT');

/** Without accents or case, so that `evora` finds Évora. */
export const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** All municipalities, in alphabetical order, loaded in a chunk of their own. */
export async function loadMunicipalities(): Promise<Municipality[]> {
  const { default: stored } = await import('./astrolabe/data/municipalities.json');
  return [...(stored as Municipality[])].sort((a, b) => collator.compare(a.name, b.name));
}
