// The look of the 3D astrolabe: thickness, gaps, materials, camera and movement. Sizes in the plane
// come from the drawing primitives and are not set here. Millimetres and radians.

import { LIGHT_VIOLET, VIOLET_BLUE } from '../preview/instrument';

// Thickness and gaps are exaggerated, so that they can be seen.
export const BODY_THICKNESS = 3;
/** From the face of the body to the rete and to the alidade, and from the rete to the rule. */
export const LAYER_GAP = 3;
/** Depth of the metal lines of the rete. */
export const RETE_DEPTH = 0.6;
/** Thickness of the rule and of the alidade. */
export const TOOL_THICKNESS = 1;
export const VANE_THICKNESS = 1.2;
/** How far an engraving stands off its surface, to be drawn over it. */
export const LIFT = 0.06;
/**
 * Added in quadrature to every stroke: the screen cannot draw the finest ones steadily. Thin lines
 * gain the most, and heavier ones stay heavier.
 */
export const LINE_SPREAD = 0.18;
/** The head of the pin, and how far the pin comes out of the last layer. */
export const PIN_HEAD = { radius: 2.6, height: 1.2 };
/** Largest distance between a curve and the straight pieces that stand for it. */
export const CURVE_TOLERANCE = 0.02;

/** Dots per millimetre of the textures that carry the text. */
export const TEXT_PIXELS_PER_MM = 8;
export const TEXT_FONT = "'Archivo Variable', Arial, sans-serif";

export const COLOURS = {
  /** Lines of the body, the rule and the alidade, as in the flat drawing. */
  engraved: LIGHT_VIOLET,
  /** Lines and stars of the rete. */
  rete: VIOLET_BLUE,
};

export const MATERIALS = {
  glass: { color: '#e9e7ff', metalness: 0.1, roughness: 0.08, opacity: 0.72 },
  /** The sides of the body, of the rule and of the alidade, the vane walls and the pin. */
  metal: { color: '#cfcde0', metalness: 0.95, roughness: 0.24 },
  /** The faces of the rule and of the alidade: what is under them stays readable. */
  blade: { color: '#f2f1fa', metalness: 0.45, roughness: 0.2, opacity: 0.7 },
  rete: { metalness: 0.55, roughness: 0.3 },
  film: { color: '#a99dff', opacity: 0.07 },
};

export const LIGHT = { intensity: 1.2, position: [-200, 260, 400] as const };

export const CAMERA = {
  /** Vertical field of view in radians: narrow, so that proportions stay close to the drawing. */
  fieldOfView: (18 * Math.PI) / 180,
};

export const MAX_PIXEL_RATIO = 1.75;

export const MOTION = {
  /** Where the astrolabe rests, turned just enough to show its depth. */
  rest: { yaw: -0.24, pitch: 0.06 },
  entranceSeconds: 2.2,
  /** How much further it swings on the way to its rest. */
  entranceSway: -0.32,
  /** Largest tilt towards the pointer. */
  tilt: { yaw: 0.14, pitch: 0.09 },
  /** Time in which the tilt covers most of the way to the pointer. */
  tiltSeconds: 0.18,
  /** Radians turned for each CSS pixel dragged. */
  dragPerPixel: 0.008,
  maxPitch: 0.85,
};
