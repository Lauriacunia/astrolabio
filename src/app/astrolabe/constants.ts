// Fixed numbers of the instrument (docs/plan.md, "Constants"). Millimetres and radians.

export const DEGREE = Math.PI / 180;

export const toRadians = (degrees: number): number => degrees * DEGREE;
export const toDegrees = (radians: number): number => radians / DEGREE;

/** Obliquity of the ecliptic. */
export const OBLIQUITY = 23.436 * DEGREE;

/** Radius of the Tropic of Capricorn: the edge of the plate and of the rete. */
export const CAPRICORN_RADIUS = 85;

/** Radius of the equator, `R` in the plan. About 55.796 mm. */
export const EQUATOR_RADIUS = CAPRICORN_RADIUS / Math.tan((Math.PI / 2 + OBLIQUITY) / 2);

/** Outer edge of the mother. */
export const MOTHER_RADIUS = 95;

/** Altitude of the Sun at the end of astronomical twilight. */
export const TWILIGHT_ALTITUDE = -18 * DEGREE;
