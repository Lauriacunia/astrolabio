// How the astrolabe is turned: the entrance, the tilt towards the pointer and what was dragged.

import { MOTION } from './constants';

export interface Pose {
  yaw: number;
  pitch: number;
}

const SETTLED = 1e-4;

const smooth = (t: number): number => t * t * (3 - 2 * t);

export class Motion {
  private elapsed: number;
  private readonly dragged: Pose = { yaw: 0, pitch: 0 };
  private readonly tilted: Pose = { yaw: 0, pitch: 0 };
  private target: Pose = { yaw: 0, pitch: 0 };

  /** With reduced motion it rests from the start, and only dragging turns it. */
  constructor(private readonly reduced: boolean) {
    this.elapsed = reduced ? MOTION.entranceSeconds : 0;
  }

  get pose(): Pose {
    const progress = smooth(this.elapsed / MOTION.entranceSeconds);
    const sway = MOTION.entranceSway * Math.sin(Math.PI * progress);
    const pitch = MOTION.rest.pitch * progress + this.dragged.pitch + this.tilted.pitch;
    return {
      yaw: MOTION.rest.yaw * progress + sway + this.dragged.yaw + this.tilted.yaw,
      pitch: Math.max(-MOTION.maxPitch, Math.min(MOTION.maxPitch, pitch)),
    };
  }

  get moving(): boolean {
    return (
      this.elapsed < MOTION.entranceSeconds ||
      Math.abs(this.target.yaw - this.tilted.yaw) > SETTLED ||
      Math.abs(this.target.pitch - this.tilted.pitch) > SETTLED
    );
  }

  /** Where the pointer is over the drawing, from -1 to 1 each way; (0, 0) when it has left. */
  point(x: number, y: number): void {
    if (this.reduced) return;
    this.target = { yaw: x * MOTION.tilt.yaw, pitch: y * MOTION.tilt.pitch };
  }

  /** Turns by a drag of this many CSS pixels. */
  drag(dx: number, dy: number): void {
    this.dragged.yaw += dx * MOTION.dragPerPixel;
    // Kept within reach, so that dragging back answers at once.
    const limit = MOTION.maxPitch;
    this.dragged.pitch = Math.max(
      -limit,
      Math.min(limit, this.dragged.pitch + dy * MOTION.dragPerPixel),
    );
  }

  advance(seconds: number): void {
    this.elapsed = Math.min(MOTION.entranceSeconds, this.elapsed + seconds);
    const share = 1 - Math.exp(-seconds / MOTION.tiltSeconds);
    for (const axis of ['yaw', 'pitch'] as const) {
      const left = this.target[axis] - this.tilted[axis];
      this.tilted[axis] =
        Math.abs(left) > SETTLED ? this.tilted[axis] + left * share : this.target[axis];
    }
  }
}
