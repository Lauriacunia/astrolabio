import type { Municipality } from './data/types';

const collator = new Intl.Collator('pt-PT');

/** All municipalities, in alphabetical order, loaded in a chunk of their own. */
export async function loadMunicipalities(): Promise<Municipality[]> {
  const { default: stored } = await import('./data/municipalities.json');
  return [...(stored as Municipality[])].sort((a, b) => collator.compare(a.name, b.name));
}
