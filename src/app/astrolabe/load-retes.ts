// The precalculated retes, apart from retes.ts so that loading them does not bring the code that
// builds them.

import type { Retes } from './retes';

/** Loads the stored drawings, which the bundler puts in a chunk of their own. */
export async function loadRetes(): Promise<Retes> {
  const { default: stored } = await import('./data/retes.json');
  // The compiler reads JSON as plain strings and numbers; retes.spec.ts checks the contents.
  return stored as unknown as Retes;
}
