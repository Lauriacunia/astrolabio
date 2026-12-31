import { Service, computed, inject, linkedSignal } from '@angular/core';

import { DEGREE, toDegrees, toRadians } from '../astrolabe/constants';
import {
  altitudeOnBack,
  alidadeTurnForLongitude,
  calendarDay,
  clockMinutes,
  dayIndex,
  hourQuality,
  momentAt,
  onPlate,
  solarTimeOnRule,
  summerTimeOn,
  sunOfDay,
  tableMinutes,
  turnsAt,
  wholeMinutes,
  wrapTurn,
  zodiacPlace,
  type HourQuality,
  type Turns,
} from '../astrolabe/readings';
import { LessonStore } from './lesson-store';
import type { Scene, Side } from './lessons';

export type Part = keyof Turns;

/** The finest movement of each part, in degrees: half the size of what can be read, or a minute. */
const STEP: Readonly<Record<Part, number>> = { rete: 0.25, rule: 0.25, alidade: 0.5 };

/** Before the municipalities have loaded. */
const EMPTY: Scene = {
  side: 'front',
  day: 0,
  year: 2027,
  turns: { rete: 0, rule: 0, alidade: 0 },
  plateOnly: true,
  lights: [],
  sun: false,
};

/**
 * The position of the virtual astrolabe, and what it reads. Each step of a lesson sets it anew, and
 * the reader turns it from there.
 */
@Service({ autoProvided: false })
export class AstrolabeState {
  private readonly lessons = inject(LessonStore);

  private readonly scene = computed(() => this.lessons.step()?.scene ?? EMPTY);

  readonly municipality = this.lessons.municipality;
  readonly latitude = computed(() => toRadians(this.municipality()?.latitude ?? 0));

  /** Whether it shows the sky of this moment, instead of the step of the lesson. */
  private readonly liveState = linkedSignal({ source: this.scene, computation: () => false });
  readonly live = this.liveState.asReadonly();

  readonly side = linkedSignal<Side>(() => this.scene().side);
  /** Whether the drawing is magnified. Each step starts showing all of it. */
  readonly zoomed = linkedSignal({ source: this.scene, computation: () => false });
  // What was last done with the parts, for where the magnified view looks.
  private readonly onDateState = linkedSignal({ source: this.scene, computation: () => false });
  private readonly ruleMovedState = linkedSignal({ source: this.scene, computation: () => false });
  /** The alidade lies on the date, as a new date or a night leaves it, until it is moved. */
  readonly onDate = this.onDateState.asReadonly();
  /** The rule was moved by the reader, and nothing else that bears on the Sun since. */
  readonly ruleMoved = this.ruleMovedState.asReadonly();
  private readonly dayState = linkedSignal(() => this.scene().day);
  readonly day = this.dayState.asReadonly();
  readonly date = computed(() => calendarDay(this.day()));

  private readonly reteState = linkedSignal(() => this.scene().turns.rete);
  private readonly ruleState = linkedSignal(() => this.scene().turns.rule);
  private readonly alidadeState = linkedSignal(() => this.scene().turns.alidade);
  readonly rete = this.reteState.asReadonly();
  readonly rule = this.ruleState.asReadonly();
  readonly alidade = this.alidadeState.asReadonly();
  readonly turns = computed<Turns>(() => ({
    rete: this.rete(),
    rule: this.rule(),
    alidade: this.alidade(),
  }));

  private readonly summer = linkedSignal(() =>
    summerTimeOn({ ...this.date(), year: this.scene().year }),
  );

  /** The Sun's place of the date, on the plate. */
  readonly sun = computed(() => onPlate(sunOfDay(this.day()), this.rete(), this.latitude()));
  readonly zodiac = computed(() => zodiacPlace(this.date().longitude));

  // What is shown on the drawing, which in the sky of this moment is all of it.
  readonly plateOnly = computed(() => !this.live() && this.scene().plateOnly);
  readonly lights = computed(() => (this.live() ? [] : this.scene().lights));
  readonly sunMarked = computed(() => this.live() || this.scene().sun);
  readonly curve = computed(() => {
    if (!this.live()) return this.scene().curve;
    const { altitude } = this.sun();
    return altitude < 0 ? undefined : Math.round(toDegrees(altitude));
  });
  readonly rays = computed(() => {
    if (!this.live()) return this.scene().rays;
    const { altitude } = this.sun();
    return altitude > 0 ? altitude : undefined;
  });

  /** Degrees to the half degree, or nothing for the Sun below the horizon. */
  readonly altitude = computed(() => {
    // By night nothing is measured: the alidade then lies on the date, whichever side is seen.
    if (this.live() && this.sun().altitude < 0) return undefined;
    const radians = this.side() === 'front' ? this.sun().altitude : altitudeOnBack(this.alidade());
    return radians < 0 ? undefined : Math.round(toDegrees(radians) * 2) / 2;
  });
  readonly solarMinutes = computed(() =>
    wholeMinutes(solarTimeOnRule(this.rule(), this.sun().hourAngle)),
  );
  readonly table = computed(() => {
    const municipality = this.municipality();
    const { month, day } = this.date();
    return municipality ? tableMinutes(municipality, month, day, this.summer()) : undefined;
  });
  readonly clockMinutes = computed(() => {
    const table = this.table();
    return table === undefined ? undefined : clockMinutes(this.solarMinutes(), table);
  });

  turn(part: Part, radians: number): void {
    const step = STEP[part] * DEGREE;
    const turn = wrapTurn(Math.round(radians / step) * step);
    ({ rete: this.reteState, rule: this.ruleState, alidade: this.alidadeState })[part].set(turn);
    if (part === 'alidade') this.onDateState.set(false);
    else this.ruleMovedState.set(part === 'rule');
  }

  /** Takes the Sun's place of a date, and lays the alidade on it, as on paper. */
  setDay(day: number): void {
    this.dayState.set(day);
    this.alidadeState.set(alidadeTurnForLongitude(this.date().longitude));
    this.onDateState.set(true);
    this.ruleMovedState.set(false);
  }

  /** Puts the parts where an answer asks, without rounding. */
  place({ day, rete, rule, alidade }: Partial<Turns> & { day?: number }): void {
    if (day !== undefined) this.dayState.set(day);
    if (rete !== undefined) this.reteState.set(rete);
    if (rule !== undefined) this.ruleState.set(rule);
    if (alidade !== undefined) {
      this.alidadeState.set(alidade);
      this.onDateState.set(false);
    }
    if (rete !== undefined || rule !== undefined) this.ruleMovedState.set(false);
  }

  /** The sky over the municipality at an instant. Says whether the hour can be read by the Sun. */
  show(instant: Date): { up: boolean; quality: HourQuality } | undefined {
    const municipality = this.municipality();
    if (!municipality) return undefined;
    const moment = momentAt(instant, municipality);
    const day = dayIndex(moment.date.month, moment.date.day);

    this.liveState.set(true);
    this.summer.set(moment.summer);
    this.place({ day, ...turnsAt(day, moment.solarHours, this.latitude()) });
    // Again, as the date brings the summer time of its own year.
    this.summer.set(moment.summer);

    const { altitude } = this.sun();
    // By night the alidade was laid on the date.
    this.onDateState.set(altitude <= 0);
    return { up: altitude > 0, quality: hourQuality(sunOfDay(day), this.latitude(), altitude) };
  }

  /** Back from the sky of this moment to the step of the lesson. */
  leaveLive(): void {
    const scene = this.scene();
    this.liveState.set(false);
    this.side.set(scene.side);
    this.place({ day: scene.day, ...scene.turns });
    this.summer.set(summerTimeOn({ ...this.date(), year: scene.year }));
  }
}
