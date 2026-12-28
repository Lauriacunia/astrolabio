// How the astrolabe is turned: the entrance, the tilt towards the pointer and what was dragged. In
// the exploded view the entrance also opens the stack, and waits until it is asked for.

import { EXPLODED, MOTION } from './constants';
import type { Pose } from './framing';

const SETTLED = 1e-4;

const smooth = (t: number): number => t * t * (3 - 2 * t);
const within = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));

export interface Manner {
  /** Where the astrolabe rests. */
  rest: Pose;
  entranceSeconds: number;
  /** The share of the rest pose at which the entrance starts. */
  from: number;
  /** How much further it swings on the way to its rest. */
  entranceSway: number;
  tilt: Pose;
  dragLimit: Pose;
  maxPitch: number;
  /** The entrance waits for `start`. */
  held: boolean;
}

/** The astrolabe of the hero: turns into place as soon as it is drawn. */
export const ENTRANCE: Manner = {
  rest: MOTION.rest,
  entranceSeconds: MOTION.entranceSeconds,
  from: 0,
  entranceSway: MOTION.entranceSway,
  tilt: MOTION.tilt,
  dragLimit: { yaw: Infinity, pitch: MOTION.maxPitch },
  maxPitch: MOTION.maxPitch,
  held: false,
};

/** The exploded view, whose rest is set from the shape of its canvas. */
export const OPENING: Manner = {
  rest: { yaw: 0, pitch: 0 },
  entranceSeconds: EXPLODED.seconds,
  from: EXPLODED.from,
  entranceSway: 0,
  tilt: EXPLODED.tilt,
  dragLimit: EXPLODED.dragLimit,
  maxPitch: EXPLODED.maxPitch,
  held: true,
};

export class Motion {
  rest: Pose;
  private elapsed: number;
  private held: boolean;
  private readonly dragged: Pose = { yaw: 0, pitch: 0 };
  private readonly tilted: Pose = { yaw: 0, pitch: 0 };
  private target: Pose = { yaw: 0, pitch: 0 };

  /** With reduced motion it rests from the start, and only dragging turns it. */
  constructor(
    private readonly reduced: boolean,
    private readonly manner: Manner = ENTRANCE,
  ) {
    this.rest = manner.rest;
    this.held = manner.held;
    this.elapsed = reduced ? manner.entranceSeconds : 0;
  }

  /** How far the entrance has gone, eased, from 0 to 1. */
  get progress(): number {
    return smooth(this.elapsed / this.manner.entranceSeconds);
  }

  get pose(): Pose {
    const { from, entranceSway, maxPitch } = this.manner;
    const progress = this.progress;
    const share = from + (1 - from) * progress;
    const sway = entranceSway * Math.sin(Math.PI * progress);
    return {
      yaw: this.rest.yaw * share + sway + this.dragged.yaw + this.tilted.yaw,
      pitch: within(this.rest.pitch * share + this.dragged.pitch + this.tilted.pitch, maxPitch),
    };
  }

  get moving(): boolean {
    return (
      (!this.held && this.elapsed < this.manner.entranceSeconds) ||
      Math.abs(this.target.yaw - this.tilted.yaw) > SETTLED ||
      Math.abs(this.target.pitch - this.tilted.pitch) > SETTLED
    );
  }

  /** Lets a held entrance begin. It runs once. */
  start(): void {
    this.held = false;
  }

  /** Where the pointer is over the drawing, from -1 to 1 each way; (0, 0) when it has left. */
  point(x: number, y: number): void {
    if (this.reduced) return;
    this.target = { yaw: x * this.manner.tilt.yaw, pitch: y * this.manner.tilt.pitch };
  }

  /** Turns by a drag of this many CSS pixels. */
  drag(dx: number, dy: number): void {
    // Kept within reach, so that dragging back answers at once.
    const { yaw, pitch } = this.manner.dragLimit;
    this.dragged.yaw = within(this.dragged.yaw + dx * MOTION.dragPerPixel, yaw);
    this.dragged.pitch = within(this.dragged.pitch + dy * MOTION.dragPerPixel, pitch);
  }

  advance(seconds: number): void {
    if (!this.held) {
      this.elapsed = Math.min(this.manner.entranceSeconds, this.elapsed + seconds);
    }
    const share = 1 - Math.exp(-seconds / MOTION.tiltSeconds);
    for (const axis of ['yaw', 'pitch'] as const) {
      const left = this.target[axis] - this.tilted[axis];
      this.tilted[axis] =
        Math.abs(left) > SETTLED ? this.tilted[axis] + left * share : this.target[axis];
    }
  }
}
