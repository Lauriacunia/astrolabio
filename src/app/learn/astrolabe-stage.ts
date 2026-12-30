import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';

import { CAPRICORN_RADIUS, DEGREE, OBLIQUITY, toDegrees } from '../astrolabe/constants';
import {
  altitudeCircle,
  declinationRadius,
  retePoint,
  zenith,
  type Equatorial,
} from '../astrolabe/projection';
import { DISC, DISC_DROP } from '../preview/instrument';
import type { Part } from './astrolabe-state';
import type { Layers } from './learn-drawings';
import type { Light, Side } from './lessons';

/** The pin, in the millimetres of the frame from its top left corner. */
const PIN = { x: DISC.width / 2, y: DISC.height / 2 + DISC_DROP };

/** How far a pointer moves, in pixels, before a part follows it. */
const SLOP = 4;

interface Drag {
  part: Part;
  pointer: number;
  x: number;
  y: number;
  angle: number;
  turn: number;
  moving: boolean;
}

/**
 * The drawings stacked and turned, and dragged by mouse, finger or pen. Turning moves images that
 * are already drawn. Every movement has a slider as well, so this is one image to assistive
 * technology.
 */
@Component({
  selector: 'app-astrolabe-stage',
  templateUrl: './astrolabe-stage.html',
  styleUrl: './astrolabe-stage.scss',
  // A second finger, wherever it lands, is for zooming: the first one then lets go.
  host: { '(document:pointerdown)': 'landed($event)' },
})
export class AstrolabeStage {
  readonly side = input.required<Side>();
  readonly layers = input.required<Layers>();
  readonly label = input.required<string>();
  /** Radians, anticlockwise. */
  readonly rete = input.required<number>();
  readonly rule = input.required<number>();
  readonly alidade = input.required<number>();
  readonly latitude = input.required<number>();
  /** The altitude, in degrees, of a curve of the plate to light up. */
  readonly curve = input<number>();
  /** The place of the Sun to mark on the rete. */
  readonly sun = input<Equatorial>();
  /** The altitude of the Sun, in radians, to show its light falling on the back. */
  readonly light = input<number>();

  /** Without the rete and the rule. */
  readonly plateOnly = input(false);
  readonly lights = input<readonly Light[]>([]);
  /** The point, in fractions of the frame, to magnify the drawing on. */
  readonly zoom = input<{ x: number; y: number }>();

  readonly turned = output<{ part: Part; turn: number }>();

  /** What is turned, which is larger than the frame when magnified. */
  private readonly view = viewChild.required<ElementRef<HTMLElement>>('view');
  private drag?: Drag;
  /** While a part is dragged, the view stays still under the finger. */
  private readonly held = signal<{ x: number; y: number } | undefined>(undefined);
  protected readonly at = computed(() => {
    const at = this.zoom() && (this.held() ?? this.zoom());
    return at && { x: `${at.x * 100}%`, y: `${at.y * 100}%` };
  });

  protected readonly viewBox = `${-PIN.x} ${-PIN.y} ${DISC.width} ${DISC.height}`;
  protected readonly plateRadius = CAPRICORN_RADIUS;

  /** CSS turns clockwise. */
  private readonly css = (radians: number): string => `${-toDegrees(radians)}deg`;
  protected readonly reteTurn = computed(() => this.css(this.rete()));
  protected readonly ruleTurn = computed(() => this.css(this.rule()));
  protected readonly alidadeTurn = computed(() => this.css(this.alidade()));

  protected readonly circle = computed(() => {
    const altitude = this.curve();
    if (altitude === undefined || altitude < 0) return undefined;
    const { centre, radius } = altitudeCircle(altitude * DEGREE, this.latitude());
    return { y: -centre.y, radius };
  });

  protected readonly lit = computed(() => new Set(this.lights()));
  protected readonly horizon = computed(() => {
    const { centre, radius } = altitudeCircle(0, this.latitude());
    return { y: -centre.y, radius };
  });
  protected readonly zenithY = computed(() => -zenith(this.latitude()).y);
  /** The altitude curves of every 10°, lit together. */
  protected readonly curves = computed(() =>
    [10, 20, 30, 40, 50, 60, 70, 80].map((altitude) => {
      const { centre, radius } = altitudeCircle(altitude * DEGREE, this.latitude());
      return { y: -centre.y, radius };
    }),
  );
  /** The paths of the Sun on the longest and on the shortest day. */
  protected readonly tropics = [declinationRadius(OBLIQUITY), declinationRadius(-OBLIQUITY)];

  /** Where the Sun's place is on the rete before it is turned, in percent of the frame. */
  protected readonly marker = computed(() => {
    const sun = this.sun();
    if (!sun) return undefined;
    const { x, y } = retePoint(sun);
    return {
      x: ((PIN.x + x) / DISC.width) * 100,
      y: ((PIN.y - y) / DISC.height) * 100,
    };
  });

  /** The rays as the alidade turned to the Sun would take them, from its upper right. */
  protected readonly raysTurn = computed(() => {
    const light = this.light();
    return light === undefined || light <= 0 ? undefined : -toDegrees(light);
  });

  protected grab(event: PointerEvent, part: Part): void {
    if (event.button !== 0 || !event.isPrimary) return;
    const target = event.target as Element;
    target.setPointerCapture?.(event.pointerId);
    this.drag = {
      part,
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      angle: this.angleOf(event),
      turn: this[part](),
      moving: false,
    };
    this.held.set(this.zoom());
  }

  protected landed(event: PointerEvent): void {
    if (event.pointerId !== this.drag?.pointer) this.letGo();
  }

  protected move(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (!drag.moving) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < SLOP) return;
      drag.moving = true;
    }
    this.turned.emit({ part: drag.part, turn: drag.turn + this.angleOf(event) - drag.angle });
  }

  protected release(event: PointerEvent): void {
    if (this.drag?.pointer === event.pointerId) this.letGo();
  }

  private letGo(): void {
    this.drag = undefined;
    this.held.set(undefined);
  }

  /** The direction of the pointer from the pin, anticlockwise. */
  private angleOf({ clientX, clientY }: PointerEvent): number {
    const { left, top, width, height } = this.view().nativeElement.getBoundingClientRect();
    return Math.atan2(top + (height * PIN.y) / DISC.height - clientY, clientX - (left + width / 2));
  }
}
