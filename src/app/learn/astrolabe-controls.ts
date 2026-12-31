import { Component, computed, inject, linkedSignal } from '@angular/core';

import { DEGREE, toDegrees } from '../astrolabe/constants';
import { SIGN_NAMES } from '../astrolabe/data/names';
import {
  altitudeOnBack,
  reteTurnFor,
  ruleTurnFor,
  ruleTurnOver,
  sunOfDay,
  wrapHalf,
  wrapTurn,
} from '../astrolabe/readings';
import { formatTime } from '../astrolabe/time-table';
import { AstrolabeState, type Part } from './astrolabe-state';
import { LessonStore } from './lesson-store';
import type { Side } from './lessons';
import { formatDate, formatDegrees } from './reading-format';

/** The choice of side, and a slider for each part that turns. */
@Component({
  selector: 'app-astrolabe-controls',
  templateUrl: './astrolabe-controls.html',
  styleUrl: './astrolabe-controls.scss',
})
export class AstrolabeControls {
  protected readonly state = inject(AstrolabeState);
  private readonly lessons = inject(LessonStore);

  protected readonly sides: readonly { value: Side; name: string }[] = [
    { value: 'front', name: 'Frente' },
    { value: 'back', name: 'Verso' },
  ];

  /** The hour angle of the Sun's place: noon in the middle, and time running to the right. */
  protected readonly reteValue = computed(
    () => Math.round(toDegrees(this.state.sun().hourAngle) * 4) / 4,
  );
  protected readonly reteText = computed(() => {
    const { side } = this.state.sun();
    const where = side === 'E' ? 'a leste' : 'a oeste';
    const altitude = this.state.sun().altitude;
    return altitude < 0
      ? `Sol abaixo do horizonte, ${where}`
      : `Sol a ${formatDegrees(Math.round(toDegrees(altitude) * 2) / 2)} de altura, ${where}`;
  });

  /** The time under the right end of the rule, in minutes: it moves without jumps. */
  protected readonly ruleValue = computed(() => {
    const hours = 12 + (Math.PI / 2 - this.state.rule()) / (15 * DEGREE);
    return Math.round((((hours % 24) + 24) % 24) * 60) % 1440;
  });
  protected readonly ruleText = computed(() => {
    const text = `Hora solar ${formatTime(this.state.solarMinutes())}`;
    // What the eye sees: the edge of the rule over the Sun's place, by either end.
    const off = this.state.rule() - ruleTurnOver(this.state.sun().hourAngle);
    const over = Math.abs(Math.sin(off)) < Math.sin(DEGREE);
    return over && this.state.sunMarked() ? `${text}, no lugar do Sol` : text;
  });

  protected readonly alidadeValue = computed(
    () => (Math.round(toDegrees(wrapTurn(this.state.alidade())) * 2) / 2) % 360,
  );
  protected readonly alidadeText = computed(() => {
    const altitude = `Altura ${formatDegrees(Math.round(toDegrees(altitudeOnBack(this.state.alidade())) * 2) / 2)}`;
    // The light on the target, which is seen on the drawing, is said as well.
    const rays = this.state.rays();
    const onTarget =
      rays !== undefined && Math.abs(wrapHalf(this.state.alidade() - rays)) < 0.75 * DEGREE;
    return onTarget ? `${altitude}, a luz cai no alvo` : altitude;
  });

  protected readonly dayText = computed(() => {
    const { sign, degree } = this.state.zodiac();
    return `${formatDate(this.state.date())}, Sol em ${SIGN_NAMES[sign]} ${degree}°`;
  });

  /** What − or + last moved, until anything changes what it reads. */
  private readonly nudged = linkedSignal<unknown, Part | 'day' | undefined>({
    source: () => [
      this.state.turns(),
      this.state.day(),
      this.state.side(),
      this.state.live(),
      this.lessons.step(),
    ],
    computation: () => undefined,
  });
  protected readonly said = computed(() => {
    const part = this.nudged();
    return (
      part &&
      { rete: this.reteText, rule: this.ruleText, alidade: this.alidadeText, day: this.dayText }[
        part
      ]()
    );
  });

  /** One press of − or +: in degrees, in minutes for the rule, and in days for the date. */
  protected nudge(part: Part | 'day', by: number): void {
    if (part === 'rete') this.turnRete(this.reteValue() + by);
    else if (part === 'rule') this.turnRule(this.ruleValue() + by);
    else if (part === 'alidade') this.turnAlidade(this.alidadeValue() + by);
    else this.moveDay(by);
    this.nudged.set(part);
  }

  protected turnRete(degrees: number): void {
    this.state.turn('rete', reteTurnFor(sunOfDay(this.state.day()), degrees * DEGREE));
  }

  protected turnRule(minutes: number): void {
    this.state.turn('rule', ruleTurnFor(minutes / 60));
  }

  protected turnAlidade(degrees: number): void {
    this.state.turn('alidade', degrees * DEGREE);
  }

  /** The date stops at the ends of the year, as its slider does. */
  private moveDay(by: number): void {
    this.state.setDay(Math.min(364, Math.max(0, this.state.day() + by)));
  }
}
