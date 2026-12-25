// Simple line drawings of the twelve zodiac signs, drawn for this project.
// Each one fits the box from −1 to 1, with +y up. The order starts at Aries.

import type { PathCommand } from './primitives';
import type { Point } from './projection';

/** A compact form of SVG path data: M, L and C with absolute coordinates. */
function path(data: string): PathCommand[] {
  return (data.match(/[MLC][^MLC]*/g) ?? []).map((segment): PathCommand => {
    const n = segment
      .slice(1)
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const point = (i: number): Point => ({ x: n[i], y: n[i + 1] });
    switch (segment[0]) {
      case 'M':
        return { type: 'move', to: point(0) };
      case 'L':
        return { type: 'line', to: point(0) };
      default:
        return { type: 'curve', control1: point(0), control2: point(2), to: point(4) };
    }
  });
}

function ring(x: number, y: number, r: number): PathCommand[] {
  const k = 0.5523 * r;
  return path(
    `M ${x + r},${y}
     C ${x + r},${y + k} ${x + k},${y + r} ${x},${y + r}
     C ${x - k},${y + r} ${x - r},${y + k} ${x - r},${y}
     C ${x - r},${y - k} ${x - k},${y - r} ${x},${y - r}
     C ${x + k},${y - r} ${x + r},${y - k} ${x + r},${y}`,
  );
}

const HUMPS = `M -0.95,0.55 C -0.8,0.9 -0.6,0.85 -0.6,0.5 L -0.6,-0.65
  M -0.6,0.5 C -0.45,0.95 -0.15,0.9 -0.15,0.5 L -0.15,-0.65
  M -0.15,0.5 C 0,0.95 0.3,0.9 0.3,0.5`;

export const ZODIAC_SIGNS: readonly (readonly PathCommand[])[] = [
  // Aries
  path(`M 0,-1 L 0,0.3 C 0,1.15 -1,1.15 -0.95,0.45 M 0,0.3 C 0,1.15 1,1.15 0.95,0.45`),
  // Taurus
  [
    ...ring(0, -0.4, 0.58),
    ...path(`M -0.9,0.95 C -0.4,0.95 -0.55,0.18 0,0.18 C 0.55,0.18 0.4,0.95 0.9,0.95`),
  ],
  // Gemini
  path(`M -0.4,0.7 L -0.4,-0.7 M 0.4,0.7 L 0.4,-0.7
    M -0.9,0.95 C -0.4,0.6 0.4,0.6 0.9,0.95 M -0.9,-0.95 C -0.4,-0.6 0.4,-0.6 0.9,-0.95`),
  // Cancer
  [
    ...ring(-0.5, 0.35, 0.33),
    ...ring(0.5, -0.35, 0.33),
    ...path(
      `M -0.83,0.35 C -0.7,0.95 0.3,1.05 0.95,0.6 M 0.83,-0.35 C 0.7,-0.95 -0.3,-1.05 -0.95,-0.6`,
    ),
  ],
  // Leo
  [
    ...ring(-0.5, -0.35, 0.34),
    ...path(`M -0.16,-0.35 C -0.16,0.2 -0.65,0.95 0.05,0.95 C 0.8,0.95 0.55,0.2 0.3,-0.35
      C 0.05,-0.9 0.55,-1.15 0.95,-0.7`),
  ],
  // Virgo
  path(`${HUMPS} L 0.3,-0.3 C 0.3,-0.7 0.55,-0.9 0.95,-0.85
    M 0.3,0.15 C 0.65,0.55 1.05,0.25 0.85,-0.15 C 0.65,-0.55 0.35,-0.8 0,-1`),
  // Libra
  path(`M -0.95,-0.7 L 0.95,-0.7 M -0.95,-0.2 L -0.35,-0.2
    C -0.8,0.2 -0.55,0.85 0,0.85 C 0.55,0.85 0.8,0.2 0.35,-0.2 L 0.95,-0.2`),
  // Scorpio
  path(`${HUMPS} L 0.3,-0.45 C 0.3,-0.75 0.55,-0.75 0.95,-0.65
    M 0.6,-0.35 L 0.95,-0.65 L 0.65,-1`),
  // Sagittarius
  path(`M -0.85,-0.85 L 0.85,0.85 M 0.1,0.85 L 0.85,0.85 L 0.85,0.1 M -0.6,0.05 L 0.05,-0.6`),
  // Capricorn
  path(`M -0.95,0.65 C -0.7,0.95 -0.45,0.75 -0.45,0.35 L -0.45,-0.55
    M -0.45,0.35 C -0.3,0.95 0.15,0.95 0.15,0.35 C 0.15,-0.1 0.15,-0.5 0.4,-0.55
    C 0.75,-0.65 1,-0.35 0.9,-0.1 C 0.75,0.25 0.25,0.05 0.25,-0.4 C 0.25,-0.75 0,-0.95 -0.3,-0.95`),
  // Aquarius
  path(`M -0.95,0.15 L -0.5,0.6 L 0,0.15 L 0.45,0.6 L 0.95,0.15
    M -0.95,-0.55 L -0.5,-0.1 L 0,-0.55 L 0.45,-0.1 L 0.95,-0.55`),
  // Pisces
  path(`M -0.8,0.95 C -0.15,0.45 -0.15,-0.45 -0.8,-0.95
    M 0.8,0.95 C 0.15,0.45 0.15,-0.45 0.8,-0.95 M -0.8,0 L 0.8,0`),
];

/** Scales, turns (anticlockwise) and moves a sign to its place. */
export function placeSign(
  commands: readonly PathCommand[],
  position: Point,
  halfSize: number,
  rotation: number,
): PathCommand[] {
  const cos = Math.cos(rotation) * halfSize;
  const sin = Math.sin(rotation) * halfSize;
  const move = ({ x, y }: Point): Point => ({
    x: position.x + x * cos - y * sin,
    y: position.y + x * sin + y * cos,
  });
  return commands.map((command) => {
    switch (command.type) {
      case 'close':
        return command;
      case 'curve':
        return {
          type: 'curve',
          control1: move(command.control1),
          control2: move(command.control2),
          to: move(command.to),
        };
      default:
        return { type: command.type, to: move(command.to) };
    }
  });
}
