import {
  Component,
  Injector,
  afterNextRender,
  ElementRef,
  computed,
  effect,
  inject,
  linkedSignal,
  resource,
  viewChild,
} from '@angular/core';

import { SIGN_NAMES } from '../astrolabe/data/names';
import { CARD_RETE_SUN_LIMIT } from '../astrolabe/data/page-text';
import { formatLatitude } from '../astrolabe/format';
import { sunOfDay } from '../astrolabe/readings';
import { retePoint } from '../astrolabe/projection';
import { formatTime } from '../astrolabe/time-table';
import { Router, RouterLink } from '@angular/router';

import { PlaceSelect } from '../place-select';
import { PlaceStore } from '../place-store';
import { PlaceWarning } from '../place-warning';
import { AstrolabeControls } from './astrolabe-controls';
import { AstrolabeStage } from './astrolabe-stage';
import { AstrolabeState } from './astrolabe-state';
import { LearnDrawings, type Layers } from './learn-drawings';
import { EXAMPLE_DATE, plateAnswers, sunExample } from './lesson-answers';
import { LessonPath } from './lesson-path';
import { LessonSteps } from './lesson-steps';
import { LessonStore } from './lesson-store';
import { LESSONS, type Light } from './lessons';
import { OutsideBand } from './outside-band';
import { PracticeBox } from './practice-box';
import { formatDate, formatDegrees } from './reading-format';
import { ReadingsChain, type Reading } from './readings-chain';
import { zoomFocus } from './zoom';

const LIT: Readonly<Record<Light, string>> = {
  horizon: 'o horizonte',
  zenith: 'o zénite',
  curves: 'as curvas de altura',
  noon: 'os caminhos do Sol no dia mais longo e no mais curto, e a linha do meio-dia',
  hours: 'o anel das horas',
  calendar: 'o calendário e o zodíaco',
};

/** The page `/aprender`: the lessons, on the virtual astrolabe. */
@Component({
  selector: 'app-learn-page',
  imports: [
    AstrolabeControls,
    AstrolabeStage,
    LessonPath,
    LessonSteps,
    OutsideBand,
    PlaceSelect,
    PlaceWarning,
    PracticeBox,
    ReadingsChain,
    RouterLink,
  ],
  providers: [LessonStore, AstrolabeState],
  templateUrl: './learn-page.html',
  styleUrl: './learn-page.scss',
})
export class LearnPage {
  private readonly place = inject(PlaceStore);
  private readonly drawings = inject(LearnDrawings);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');
  private readonly select = viewChild.required(PlaceSelect);
  private readonly steps = viewChild.required(LessonSteps);
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('lessonTitle');
  protected readonly state = inject(AstrolabeState);
  protected readonly lessons = inject(LessonStore);

  protected readonly slug = this.place.slug;
  protected readonly today = new Date();
  protected readonly cardReteLimit = CARD_RETE_SUN_LIMIT;
  protected readonly name = computed(() => LESSONS[this.lessons.number() - 1].title);
  protected readonly last = computed(() => (this.lessons.lesson()?.steps.length ?? 1) - 1);

  constructor() {
    // Another lesson: the focus goes to its name, which a screen reader then says.
    let shown: number | undefined;
    effect(() => {
      const number = this.lessons.number();
      if (shown !== undefined && shown !== number) {
        afterNextRender(() => this.showLesson(), { injector: this.injector });
      }
      shown = number;
    });
  }

  private showLesson(): void {
    this.title().nativeElement.focus({ preventScroll: true });
    // Back and forward return to where the reader was, which the router sees to.
    const navigation = this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation();
    if (navigation?.trigger !== 'popstate') {
      this.section().nativeElement.scrollIntoView?.({ block: 'start' });
    }
  }

  protected go(index: number): void {
    this.lessons.go(index);
    afterNextRender(() => this.steps().focus(), { injector: this.injector });
  }

  /** What has been read, or «?» until the reader has read it. */
  protected readonly readings = computed<Reading[]>(() => {
    const municipality = this.state.municipality();
    if (!municipality) return [];
    if (this.state.live()) return this.skyReadings();

    const index = this.lessons.index();
    const found = (step: number) => this.lessons.solved(step) || index > step;
    const zodiac = (place: { sign: number; degree: number } | undefined, date: string) => ({
      label: 'Lugar do Sol',
      value: place && `${place.degree}°`,
      note: place ? `${SIGN_NAMES[place.sign]} · ${date}` : date,
    });
    // Lesson 1 reads one thing only, at its last step.
    if (this.lessons.number() === 1) {
      return index < this.last()
        ? []
        : [
            zodiac(
              this.lessons.solved(index) ? plateAnswers(municipality).firstOfMay : undefined,
              '1 de maio',
            ),
          ];
    }

    const example = sunExample(municipality);
    const date = formatDate(EXAMPLE_DATE);
    const place = found(1)
      ? zodiac(example.zodiac, date)
      : { ...zodiac(undefined, ''), note: 'passo 2' };
    return [
      {
        label: 'Altura do Sol',
        value: found(0) ? formatDegrees(example.altitude) : undefined,
        note: found(0) ? 'medida no verso' : 'passo 1',
      },
      place,
      {
        label: 'Hora solar',
        value: found(3) ? formatTime(example.solarMinutes) : undefined,
        note: found(3) ? 'na ponta da régua' : 'passo 4',
      },
      {
        label: 'Hora do relógio',
        value: this.lessons.solved(4) ? formatTime(example.clockMinutes) : undefined,
        note: index >= 4 ? `soma ${formatTime(example.table)} da tabela` : 'passo 5',
      },
    ];
  });

  private skyReadings(): Reading[] {
    const altitude = this.state.altitude();
    const zodiac = this.state.zodiac();
    const table = this.state.table();
    const clock = this.state.clockMinutes();
    return [
      {
        label: 'Altura do Sol',
        value: altitude === undefined ? 'abaixo do horizonte' : formatDegrees(altitude),
        note: 'do céu de agora',
      },
      {
        label: 'Lugar do Sol',
        value: `${zodiac.degree}°`,
        note: `${SIGN_NAMES[zodiac.sign]} · ${formatDate(this.state.date())}`,
      },
      {
        label: 'Hora solar',
        value: formatTime(this.state.solarMinutes()),
        note: 'na ponta da régua',
      },
      {
        label: 'Hora do relógio',
        value: clock === undefined ? undefined : formatTime(clock),
        note: table === undefined ? '' : `soma ${formatTime(table)} da tabela`,
      },
    ];
  }

  protected readonly selected = this.place.selected;
  protected readonly latitude = computed(() => {
    const municipality = this.selected();
    return municipality ? formatLatitude(municipality.latitude) : '';
  });

  private readonly drawing = resource({
    params: () => this.state.municipality(),
    loader: ({ params }) => this.drawings.draw(params),
  });
  protected readonly failed = computed(
    () => !!this.drawing.error() || !!this.place.municipalities.error(),
  );
  /** The last drawings stay while the plate of another municipality is made. */
  protected readonly layers = linkedSignal<
    { value: Layers | undefined; failed: boolean },
    Layers | undefined
  >({
    source: () => ({
      value: this.drawing.hasValue() ? this.drawing.value() : undefined,
      failed: this.failed(),
    }),
    computation: ({ value, failed }, previous) => (failed ? undefined : (value ?? previous?.value)),
  });

  protected readonly label = computed(() => {
    const name = this.state.municipality()?.name ?? '';
    const side = this.state.side() === 'front' ? 'a frente' : 'o verso';
    const example = this.selected() ? '' : 'exemplo: ';
    const lit = this.state.lights().map((light) => ` Está aceso: ${LIT[light]}.`);
    const zoomed = this.state.zoomed() ? ' Está ampliado.' : '';
    return `Astrolábio virtual (${example}${name}): ${side}.${lit.join('')}${zoomed}`;
  });
  protected readonly markedSun = computed(() =>
    this.state.sunMarked() ? sunOfDay(this.state.day()) : undefined,
  );

  protected readonly zoomAt = computed(() => {
    if (!this.state.zoomed()) return undefined;
    const { x, y } = retePoint(sunOfDay(this.state.day()));
    const turn = this.state.rete();
    return zoomFocus({
      side: this.state.side(),
      plateOnly: this.state.plateOnly(),
      lights: this.state.lights(),
      latitude: this.state.latitude(),
      rule: this.state.rule(),
      alidade: this.state.alidade(),
      sunHourAngle: this.state.sun().hourAngle,
      curve: this.state.curve(),
      onDate: this.state.onDate(),
      ruleMoved: this.state.ruleMoved(),
      sunAt: this.state.sunMarked()
        ? {
            x: x * Math.cos(turn) - y * Math.sin(turn),
            y: x * Math.sin(turn) + y * Math.cos(turn),
          }
        : undefined,
    });
  });

  /** «Agora» was asked for without a municipality. Choosing one clears the warning. */
  protected readonly missing = linkedSignal({ source: this.selected, computation: () => false });
  /** What «Agora» found, until the municipality changes. */
  protected readonly now = linkedSignal<unknown, string>({
    source: () => [this.selected(), this.lessons.step(), this.state.live()],
    computation: () => '',
  });
  protected backToLesson(): void {
    this.state.leaveLive();
    afterNextRender(() => this.steps().focus(), { injector: this.injector });
  }

  /** The work outdoors, part by part, which step 1 of lesson 3 keeps folded. */
  protected showHow(): void {
    this.lessons.go(0);
    afterNextRender(() => this.steps().showParts(), { injector: this.injector });
  }

  protected chooseMunicipality(): void {
    this.select().focus();
  }

  protected showNow(): void {
    const municipality = this.selected();
    if (!municipality) {
      if (this.place.municipalities.isLoading()) {
        this.now.set('Os concelhos ainda estão a carregar. Espera só um momento.');
      } else if (this.place.municipalities.hasValue()) {
        this.missing.set(true);
        // After rendering, so that a screen reader finds the warning on the list it moves to.
        afterNextRender(() => this.select().focus(), { injector: this.injector });
      }
      return;
    }
    const instant = new Date();
    const sky = this.state.show(instant);
    if (!sky) return;
    const time = new Intl.DateTimeFormat('pt-PT', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: municipality.timeZone,
    }).format(instant);
    let message = `Céu de agora (${municipality.name}), às ${time}.`;
    if (!sky.up) message += ' O Sol está abaixo do horizonte: não há sombra para medir.';
    else if (sky.quality === 'poor') {
      message +=
        ' Não é boa hora para medir o Sol: um erro pequeno na altura dá um erro grande na hora.';
    }
    this.now.set(message);
  }
}
