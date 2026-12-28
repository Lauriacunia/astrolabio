// Where the camera stands so that the exploded view fills its canvas, and where a point of it then
// falls, in CSS pixels. No Three.js, DOM or Angular.

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export interface Pose {
  yaw: number;
  pitch: number;
}

/** CSS pixels kept free at each edge of the canvas. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Where the camera is, and the middle of the free part of the canvas, which it looks through. */
export interface Shot {
  x: number;
  y: number;
  distance: number;
  centre: { x: number; y: number };
  /** Tangent of the angle that one pixel spans. */
  pixel: number;
}

/**
 * A point of the exploded view after its turn: tipped about the level axis first, and then turned
 * about the vertical one, so that a turn never makes the stack fall over.
 */
export function turned({ x, y, z }: Point3, { yaw, pitch }: Pose): Point3 {
  const up = y * Math.cos(pitch) - z * Math.sin(pitch);
  const depth = y * Math.sin(pitch) + z * Math.cos(pitch);
  return {
    x: x * Math.cos(yaw) + depth * Math.sin(yaw),
    y: up,
    z: depth * Math.cos(yaw) - x * Math.sin(yaw),
  };
}

/**
 * The shot that holds `points` inside the insets. It is as close as they allow, and no closer than
 * `nearest`, so that a turn can push the camera back but never pull it in.
 */
export function frame(
  points: readonly Point3[],
  size: { width: number; height: number },
  insets: Insets,
  fieldOfView: number,
  nearest = 0,
): Shot {
  const width = Math.max(1, size.width - insets.left - insets.right);
  const height = Math.max(1, size.height - insets.top - insets.bottom);
  const pixel = (2 * Math.tan(fieldOfView / 2)) / size.height;
  // A point fits across when |x - camera.x| <= half * (distance - z), and likewise upwards.
  const extent = (axis: 'x' | 'y', half: number) => ({
    high: Math.max(...points.map((p) => p[axis] + half * p.z)),
    low: Math.min(...points.map((p) => p[axis] - half * p.z)),
  });
  const halves = { x: (pixel * width) / 2, y: (pixel * height) / 2 };
  const across = extent('x', halves.x);
  const upward = extent('y', halves.y);
  const distance = Math.max(
    nearest,
    (across.high - across.low) / (2 * halves.x),
    (upward.high - upward.low) / (2 * halves.y),
  );
  return {
    x: (across.high + across.low) / 2,
    y: (upward.high + upward.low) / 2,
    distance,
    centre: { x: insets.left + width / 2, y: insets.top + height / 2 },
    pixel,
  };
}

/** Where a point falls on the canvas, from its top left corner. */
export function onCanvas(point: Point3, { x, y, distance, centre, pixel }: Shot) {
  const scale = 1 / ((distance - point.z) * pixel);
  return { x: centre.x + (point.x - x) * scale, y: centre.y - (point.y - y) * scale };
}
