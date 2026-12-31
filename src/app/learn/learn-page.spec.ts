import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Location } from '@angular/common';
import { Router } from '@angular/router';

import { App } from '../app';
import { appConfig } from '../app.config';
import { PdfDownload } from '../pdf-download';

const SUN_WARNING = 'Nunca olhes para o Sol, nem através das miras nem ao longo da alidade.';

describe('LearnPage', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  async function open(url = '/aprender'): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    document.body.append(page);
    await settle();
    await settle();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: PdfDownload, useValue: { create: vi.fn(), save: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    page?.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const get = <T extends Element = HTMLElement>(selector: string): T =>
    page.querySelector<T>(selector)!;
  const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();
  const texts = (selector: string) => [...page.querySelectorAll(selector)].map(text);
  const url = () => TestBed.inject(Router).url;
  const select = () => get<HTMLSelectElement>('#place');
  const reading = (label: string) => {
    const box = [...page.querySelectorAll('app-readings-chain li')].find(
      (li) => text(li.querySelector('.label')!) === label,
    )!;
    return { value: text(box.querySelector('.value')!), note: text(box.querySelector('.note')!) };
  };
  const slider = (id: string) => get<HTMLInputElement>(`#${id}`);
  const button = (name: string) =>
    [...page.querySelectorAll('button')].find((each) => text(each) === name)!;
  const found = () => text(get('[role="status"].found'));
  const counter = () => text(get('.detail .count'));
  const feedback = () => text(get('app-practice-box .feedback'));

  async function click(element: HTMLElement): Promise<void> {
    element.click();
    await settle();
    await settle();
  }

  async function choose(slug: string): Promise<void> {
    select().value = slug;
    select().dispatchEvent(new Event('change'));
    await settle();
    await settle();
  }

  async function write(id: string, value: string): Promise<void> {
    const field = get<HTMLInputElement>(`#answer-${id}`);
    field.value = value;
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
    await fixture.whenStable();
  }

  async function slide(id: string, value: number): Promise<void> {
    slider(id).value = String(value);
    slider(id).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  const wait = async (milliseconds: number) => {
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
    await fixture.whenStable();
  };
  const night = () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Past midnight in Porto, on 17 April.
    vi.setSystemTime(new Date('2027-04-16T23:00:00Z'));
  };

  const step = (number: number) =>
    click(page.querySelectorAll<HTMLButtonElement>('app-lesson-steps ol[role] button')[number - 1]);

  describe('page', () => {
    it('has one title, and the example of Porto with its note', async () => {
      await open();

      expect(texts('h1')).toEqual(['Aprende a usar o teu astrolábio']);
      expect(select().value).toBe('');
      expect(text(get('.example'))).toBe(
        'Estás a ver o exemplo do Porto. Escolhe o teu concelho para aprenderes com o teu céu.',
      );
      expect(get('app-astrolabe-stage [role="img"]').getAttribute('aria-label')).toBe(
        'Astrolábio virtual (exemplo: Porto): a frente. Está aceso: o horizonte.',
      );
    });

    it('names the chosen municipality and its latitude', async () => {
      await open('/aprender?place=faro');

      expect(text(get('.chosen'))).toBe('Faro · 37,02° N');
      expect(page.querySelector('.example')).toBeNull();
    });

    it('marks its link in the header as the current page', async () => {
      await open('/aprender?place=faro');

      expect(get('header .learn').getAttribute('aria-current')).toBe('page');
      expect(get('header .brand').getAttribute('href')).toBe('/?place=faro');
    });

    it('has its own title and description', async () => {
      await open();

      expect(TestBed.inject(Title).getTitle()).toBe('Aprende a usar o teu astrolábio · Astrolab');
      expect(document.querySelector('meta[name="description"]')!.getAttribute('content')).toMatch(
        /^Aprende a usar um astrolábio/,
      );
    });

    it('keeps the municipality on the way to the first page and back, with the focus', async () => {
      await open('/aprender?place=faro');

      await click(get('header .brand'));
      expect(url()).toBe('/?place=faro');
      expect(document.activeElement).toBe(get('h1'));

      await click(get('header .learn'));
      expect(url()).toBe('/aprender?place=faro');
      expect(document.activeElement).toBe(get('h1'));
    });

    it('does not take the focus when it is opened', async () => {
      await open('/aprender?lesson=3');

      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('path of the lessons', () => {
    it('has six, of which two are links and the rest «em breve»', async () => {
      await open();

      const items = page.querySelectorAll('app-lesson-path li');
      expect(items).toHaveLength(6);
      expect([...items].map((li) => !!li.querySelector('a'))).toEqual([
        true,
        false,
        true,
        false,
        false,
        false,
      ]);
      expect(text(items[1])).toContain('Mede uma altura');
      expect(text(items[1])).toContain('em breve');
      expect(items[1].querySelector('[tabindex], button, a')).toBeNull();
    });

    it.each(['', '?lesson=2', '?lesson=9', '?lesson=abc'])(
      'opens the first lesson at "%s"',
      async (query) => {
        await open(`/aprender${query}`);

        expect(text(get('#lesson-title'))).toBe('Conhece o teu astrolábio');
      },
    );

    it('opens the lesson of the address, with its municipality', async () => {
      await open('/aprender?place=faro&lesson=3');

      expect(text(get('#lesson-title'))).toBe('As horas pelo Sol');
      expect(get('app-lesson-path [aria-current="page"]').getAttribute('href')).toBe(
        '/aprender?place=faro&lesson=3',
      );
    });

    it('changes lesson and comes back, keeping the municipality and moving the focus', async () => {
      await open('/aprender?place=faro');

      await click(get('app-lesson-path a[href*="lesson=3"]'));
      expect(url()).toBe('/aprender?place=faro&lesson=3');
      expect(document.activeElement).toBe(get('#lesson-title'));

      await click(get('app-lesson-path a[href*="lesson=1"]'));
      expect(url()).toBe('/aprender?place=faro&lesson=1');
      expect(counter()).toBe('Lição 1 · passo 1 de 6');
    });

    it('keeps the lesson when another municipality is chosen', async () => {
      await open('/aprender?lesson=3');

      await choose('funchal');

      expect(url()).toBe('/aprender?lesson=3&place=funchal');
      expect(text(get('#lesson-title'))).toBe('As horas pelo Sol');
    });
  });

  describe('steps', () => {
    it('goes on and back, and takes the focus to the text of the step', async () => {
      await open();
      expect(button('Passo anterior')).toBeUndefined();

      await click(button('Passo seguinte'));
      expect(counter()).toBe('Lição 1 · passo 2 de 6');
      expect(document.activeElement).toBe(get('.detail h3'));
      expect(text(get('app-lesson-steps [aria-current="step"]'))).toContain('O zénite');

      await click(button('Passo anterior'));
      expect(counter()).toBe('Lição 1 · passo 1 de 6');
      expect(document.activeElement).toBe(get('.detail h3'));
    });

    it('lights on the plate alone what each step of lesson 1 names', async () => {
      await open();

      expect(page.querySelector('.instrument .horizon')).not.toBeNull();
      expect(page.querySelector('.instrument img.rete')).toBeNull();
      expect(page.querySelector('.slider')).toBeNull();

      await step(2);
      expect(page.querySelector('.instrument .ring')).not.toBeNull();
      expect(page.querySelector('.instrument .horizon')).toBeNull();

      await step(3);
      expect(page.querySelectorAll('.instrument .every')).toHaveLength(8);

      await step(5);
      expect(page.querySelector('.instrument .band')).not.toBeNull();

      await step(6);
      expect(page.querySelector('.instrument img.back')).not.toBeNull();
      expect(reading('Lugar do Sol')).toEqual({ value: '?por descobrir', note: '1 de maio' });
    });

    it('leads from the last step of lesson 1 to lesson 3', async () => {
      await open('/aprender?place=faro');
      await step(6);

      await click(get('.next a'));

      expect(url()).toBe('/aprender?place=faro&lesson=3');
    });

    it('gives the double measurement after the last step of lesson 3', async () => {
      await open('/aprender?lesson=3');
      expect(page.querySelector('.improve')).toBeNull();

      await step(5);

      expect(text(get('.improve'))).toContain('Mede outra vez, ao contrário.');
    });

    it('says before lesson 3 when not to measure, and about the card rete', async () => {
      await open('/aprender?lesson=3&place=porto');

      const before = text(get('.before'));

      expect(before).toContain('De novembro a janeiro, deixa duas horas e meia.');
      expect(before).toContain('17 de novembro a 25 de janeiro');
      expect(before).toContain('Nesses dias, faz esta lição no ecrã');
      expect(before).not.toContain('Hoje');
      expect(before).not.toContain('quase no horizonte');
    });

    it('gives outdoors the hours of today and the low Sun', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2027-08-11T12:00:00Z'));
      await open('/aprender?lesson=3&place=porto');

      const outside = text(get('app-outside-band'));

      expect(outside).toContain('Hoje (Porto), não meças entre as 11:40 e as 15:40.');
      expect(outside).toContain('Também não meças com o Sol quase no horizonte');
    });
  });

  describe('warning about the Sun', () => {
    it.each(['/aprender', '/aprender?lesson=3'])(
      'stands before the first step at %s',
      async (address) => {
        await open(address);

        const warning = get('.instruction .sun-warning');

        expect(text(warning)).toContain(SUN_WARNING);
        expect(
          warning.compareDocumentPosition(get('app-lesson-steps')) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      },
    );

    it('stands outdoors too, in the lesson about the Sun', async () => {
      await open('/aprender?lesson=3');

      expect(text(get('app-outside-band .sun-warning'))).toContain(SUN_WARNING);
    });
  });

  describe('practice', () => {
    it('hides the reading until the answer is right, and reads out the feedback', async () => {
      await open('/aprender?lesson=3');
      expect(reading('Altura do Sol')).toEqual({ value: '?por descobrir', note: 'passo 1' });

      await write('altitude', '20');
      await click(button('Confirmar'));
      expect(feedback()).toBe('Ainda não. Tenta outra vez.');
      expect(reading('Altura do Sol').value).toBe('?por descobrir');

      await write('altitude', '39,5');
      await click(button('Confirmar'));
      expect(feedback()).toBe('Certo!');
      expect(get('app-practice-box .feedback').getAttribute('role')).toBe('status');
      expect(reading('Altura do Sol')).toEqual({ value: '39,5°', note: 'medida no verso' });
    });

    it('reads the Sun on 1 May once lesson 1 is answered', async () => {
      await open();
      await step(6);

      await write('sign', 'Touro');
      await write('degree', '11');
      await click(button('Confirmar'));

      expect(reading('Lugar do Sol')).toEqual({ value: '11°', note: 'Touro · 1 de maio' });
    });

    it('shows the answer, and sets the astrolabe to it', async () => {
      await open('/aprender?lesson=3');

      await click(button('Ver a resposta'));

      expect(text(get('app-practice-box .answer'))).toBe('Resposta: 39,5°.');
      expect(slider('alidade').getAttribute('aria-valuetext')).toBe(
        'Altura 39,5°, a luz cai no alvo',
      );
      expect(reading('Altura do Sol').value).toBe('39,5°');
    });

    it('takes the example of Porto through the five steps', async () => {
      await open('/aprender?lesson=3');

      await step(2);
      await write('sign', 'Leão');
      await write('degree', '19');
      await click(button('Confirmar'));
      expect(reading('Lugar do Sol')).toEqual({ value: '19°', note: 'Leão · 11 de agosto' });

      await step(3);
      await click(button('Confirmar'));
      expect(feedback()).not.toBe('Certo!');
      await click(button('Ver a resposta'));
      await click(button('Confirmar'));
      expect(feedback()).toBe('Certo!');

      await step(4);
      await write('time', '15:21');
      await click(button('Confirmar'));
      expect(reading('Hora solar').value).toBe('15:21');

      await step(5);
      await write('time', '15:21');
      await click(button('Confirmar'));
      expect(feedback()).toBe('Essa é a hora solar. Falta somar o valor da tabela.');
      await write('time', '17:01');
      await click(button('Confirmar'));
      expect(reading('Hora do relógio')).toEqual({ value: '17:01', note: 'soma 1:40 da tabela' });
    });

    it.each(['ponta-delgada', 'funchal'])('takes its numbers from %s', async (slug) => {
      await open(`/aprender?lesson=3&place=${slug}`);
      await step(5);

      await click(button('Ver a resposta'));

      expect(text(get('app-practice-box .answer'))).toMatch(
        /^Resposta: 1[45]:\d\d \+ \d:\d\d = 1[67]:\d\d\.$/,
      );
    });

    it('starts again with another municipality', async () => {
      await open('/aprender?lesson=3');
      await click(button('Ver a resposta'));

      await choose('faro');

      expect(reading('Altura do Sol').value).toBe('?por descobrir');
    });
  });

  describe('outdoors', () => {
    it('asks for the municipality and blocks nothing', async () => {
      await open('/aprender?lesson=3');

      expect(text(get('app-outside-band app-place-warning'))).toBe(
        'Falta o concelho. Escolhe um na lista para usares o teu céu.',
      );
      expect(button('Passo seguinte').disabled).toBe(false);

      await click(button('Escolher o concelho'));
      expect(document.activeElement).toBe(select());

      await choose('faro');
      expect(page.querySelector('app-outside-band app-place-warning')).toBeNull();
      expect(text(get('app-outside-band .boxes'))).toContain('Hoje (Faro), não meças entre as');
      expect(text(get('app-outside-band .boxes'))).toContain('a tabela da página 9');
    });
  });

  describe('turning the astrolabe', () => {
    it('is a pair of radio buttons that change the sliders', async () => {
      await open('/aprender?lesson=3');
      const radios = [...page.querySelectorAll<HTMLInputElement>('input[type="radio"]')];

      expect(radios.map((r) => [r.labels![0].textContent!.trim(), r.checked])).toEqual([
        ['Frente', false],
        ['Verso', true],
      ]);
      expect(texts('.slider label')).toEqual(['Alidade', 'Data']);

      await click(radios[0]);

      expect(texts('.slider label')).toEqual(['Aranha', 'Régua']);
      expect(page.querySelector('.instrument img.rete')).not.toBeNull();
    });

    it('announces what each part reads', async () => {
      await open('/aprender?lesson=3');

      await slide('alidade', 140);
      expect(slider('alidade').getAttribute('aria-valuetext')).toBe('Altura 40°');

      // 11 August is the 223rd day of the year.
      await slide('day', 222);
      expect(slider('day').getAttribute('aria-valuetext')).toBe('11 de agosto, Sol em Leão 19°');

      await step(5);
      expect(slider('rule').getAttribute('aria-valuetext')).toBe(
        'Hora solar 15:21, no lugar do Sol',
      );
      await slide('rete', 175);
      expect(slider('rete').getAttribute('aria-valuetext')).toBe(
        'Sol abaixo do horizonte, a oeste',
      );
    });
  });

  describe('«Agora»', () => {
    it('shows the sky of the municipality, and goes back to the step', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2027-04-16T09:00:00Z'));
      await open('/aprender?place=ponta-delgada');

      await click(button('Agora'));

      expect(found()).toBe('Céu de agora (Ponta Delgada), às 09:00.');
      expect(page.querySelector('.instrument img.rete')).not.toBeNull();
      // The solar time of the Azores then: two minutes of the table are one of rounding.
      expect(reading('Hora do relógio').value).toMatch(/^(8:59|9:00|9:01)$/);

      await click(button('Voltar ao passo'));
      expect(found()).toBe('');
      expect(page.querySelector('.instrument img.rete')).toBeNull();
    });

    it('says so when the Sun is down', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2027-04-16T23:00:00Z'));
      await open('/aprender?place=porto');

      await click(button('Agora'));

      expect(found()).toContain('O Sol está abaixo do horizonte: não há sombra para medir.');
      expect(reading('Altura do Sol').value).toBe('abaixo do horizonte');
    });

    it('says so when the hour cannot be read well', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2027-06-21T12:30:00Z'));
      await open('/aprender?place=porto');

      await click(button('Agora'));

      expect(found()).toContain('Não é boa hora para medir o Sol');
    });

    it('asks for the municipality, on the list', async () => {
      await open();

      await click(button('Agora'));

      expect(text(get('#now-warning'))).toContain('Falta o concelho.');
      expect(select().getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(select());

      await choose('evora');
      expect(page.querySelector('#now-warning')).toBeNull();
    });
  });

  describe('«Agora» at night', () => {
    it.each([
      ['/aprender?lesson=3&place=porto', 1],
      ['/aprender?lesson=3&place=porto', 2],
      ['/aprender?lesson=1&place=porto', 6],
    ])('reads no altitude on the back, at %s step %i', async (address, number) => {
      night();
      await open(address);
      await step(number);

      await click(button('Agora'));

      expect(get('.instrument img.back')).not.toBeNull();
      expect(reading('Altura do Sol').value).toBe('abaixo do horizonte');
      expect(page.querySelector('.instrument .rays')).toBeNull();
      expect(get('app-astrolabe-stage [role="img"]').getAttribute('aria-label')).toBe(
        'Astrolábio virtual (Porto): o verso.',
      );
    });
  });

  describe('practice after «Agora»', () => {
    const NOTE = 'Aqui no ecrã treinas com um exemplo: é 11 de agosto e já é de tarde.';

    async function lookAtTheSky(number: number): Promise<void> {
      night();
      await open('/aprender?lesson=3&place=porto');
      await step(number);
      await click(button('Agora'));
    }

    it.each([1, 2, 3, 4, 5])('goes back to step %i before showing its answer', async (number) => {
      await lookAtTheSky(number);

      await click(button('Ver a resposta'));

      expect(found()).toBe('');
      expect(button('Voltar ao passo')).toBeUndefined();
      expect(reading('Altura do Sol').value).toBe('39,5°');
      expect(text(get('app-practice-box .answer'))).toContain('Resposta:');
    });

    it('does not judge the sky of now as the answer of the example', async () => {
      await lookAtTheSky(3);

      await click(button('Confirmar'));

      expect(feedback()).toBe(NOTE);
      expect(found()).toBe('');
      expect(button('Voltar ao passo')).toBeUndefined();
    });
  });

  describe('feedback', () => {
    it('goes away when the parts turn', async () => {
      await open('/aprender?lesson=3');
      await step(3);
      await click(button('Confirmar'));
      expect(feedback()).not.toBe('');

      await slide('rete', 20);

      expect(feedback()).toBe('');
    });

    it('empties before it says the same again', async () => {
      await open('/aprender?lesson=3');
      await write('altitude', '20');
      await click(button('Confirmar'));
      const message = feedback();

      await click(button('Confirmar'));
      expect(feedback()).toBe('');

      await wait(150);
      expect(feedback()).toBe(message);
    });

    const invalid = () =>
      [...page.querySelectorAll('app-practice-box [aria-invalid="true"]')].map((field) => field.id);

    it('names the wrong field of two, and links the message to it', async () => {
      await open();
      await step(4);
      await write('longest', '72');
      await write('shortest', '50');

      await click(button('Confirmar'));

      expect(feedback()).toContain('«Dia mais curto, em graus»');
      expect(feedback()).not.toContain('«Dia mais longo');
      expect(invalid()).toEqual(['answer-shortest']);
      expect(get('#answer-shortest').getAttribute('aria-describedby')).toBe('practice-feedback');
      expect(get('#practice-feedback').textContent).toContain('Dia mais curto');
      expect(get('#answer-longest').hasAttribute('aria-describedby')).toBe(false);

      await write('shortest', '25');
      expect(invalid()).toEqual([]);
    });

    it('marks the wrong one of the sign and the degree', async () => {
      await open('/aprender?lesson=3');
      await step(2);
      await write('sign', 'Leão');
      await write('degree', '2');
      await click(button('Confirmar'));
      expect(invalid()).toEqual(['answer-degree']);

      await write('sign', 'Touro');
      await write('degree', '19');
      await click(button('Confirmar'));
      expect(invalid()).toEqual(['answer-sign']);
    });
  });

  describe('history of the browser', () => {
    it('goes back and forward between lessons and pages', async () => {
      await open('/aprender?place=faro');
      const router = TestBed.inject(Router);
      const location = TestBed.inject(Location);
      router.setUpLocationChangeListener();
      const description = () =>
        document.querySelector('meta[name="description"]')!.getAttribute('content')!;
      const move = async (to: 'back' | 'forward') => {
        location[to]();
        await settle();
        await settle();
      };

      await click(get('app-lesson-path a[href*="lesson=3"]'));
      await click(get('header .brand'));
      expect(TestBed.inject(Title).getTitle()).toBe('Astrolab: constrói o teu astrolábio grátis');
      expect(description()).toMatch(/^Escolhe o teu concelho/);

      await move('back');
      expect(url()).toBe('/aprender?place=faro&lesson=3');
      expect(text(get('#lesson-title'))).toBe('As horas pelo Sol');
      expect(description()).toMatch(/^Aprende a usar um astrolábio/);
      expect(document.activeElement).toBe(get('h1'));

      await move('back');
      expect(url()).toBe('/aprender?place=faro');
      expect(text(get('#lesson-title'))).toBe('Conhece o teu astrolábio');

      await move('forward');
      expect(text(get('#lesson-title'))).toBe('As horas pelo Sol');

      await move('forward');
      expect(url()).toBe('/?place=faro');
      expect(TestBed.inject(Title).getTitle()).toBe('Astrolab: constrói o teu astrolábio grátis');
    });
  });

  describe('step in the address', () => {
    it('is written from 1, replacing the entry, and kept with another concelho', async () => {
      await open('/aprender?lesson=3&place=faro');
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate');

      await click(button('Passo seguinte'));
      expect(url()).toBe('/aprender?lesson=3&place=faro&step=2');
      expect(navigate.mock.lastCall![1]).toMatchObject({ replaceUrl: true, scroll: 'manual' });

      await choose('porto');
      expect(url()).toBe('/aprender?lesson=3&place=porto&step=2');
      expect(counter()).toBe('Lição 3 · passo 2 de 5');
    });

    it('opens the step of the address, without taking the focus', async () => {
      await open('/aprender?lesson=3&step=4');

      expect(counter()).toBe('Lição 3 · passo 4 de 5');
      expect(document.activeElement).toBe(document.body);
      expect(get('app-lesson-path a[href*="lesson=3"]').getAttribute('href')).toContain('step=4');
    });

    for (const step of ['0', '6', '-1', '2.5', 'two', '']) {
      it(`starts at step 1 with «step=${step}»`, async () => {
        await open(`/aprender?lesson=3&step=${step}`);

        expect(counter()).toBe('Lição 3 · passo 1 de 5');
      });
    }

    it('starts another lesson at 1, and comes back to the step with «back»', async () => {
      await open('/aprender?lesson=3&step=3');
      const router = TestBed.inject(Router);
      router.setUpLocationChangeListener();

      await click(get('app-lesson-path a[href*="lesson=1"]'));
      expect(url()).toBe('/aprender?lesson=1');
      expect(counter()).toBe('Lição 1 · passo 1 de 6');

      TestBed.inject(Location).back();
      await settle();
      await settle();
      expect(counter()).toBe('Lição 3 · passo 3 de 5');
    });
  });

  describe('the six parts outdoors', () => {
    const details = () => get<HTMLDetailsElement>('.detail details');

    it('are folded in step 1 of lesson 3, after the warning about the Sun', async () => {
      await open('/aprender?lesson=3');

      expect(details().open).toBe(false);
      expect(text(details().querySelector('summary')!)).toBe('Como se faz lá fora');
      expect(details().querySelectorAll('li')).toHaveLength(6);
      expect(text(get('.detail > p'))).toBe('É no verso que se mede.');
      expect(
        get('.instruction .sun-warning').compareDocumentPosition(details()) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('are opened from the work outdoors, on step 1, and only written once', async () => {
      await open('/aprender?lesson=3&step=4');

      await click(button('Como se faz lá fora'));

      expect(counter()).toBe('Lição 3 · passo 1 de 5');
      expect(details().open).toBe(true);
      expect(document.activeElement).toBe(details().querySelector('summary'));
      expect(page.querySelectorAll('.parts')).toHaveLength(1);
    });
  });

  describe('to the first page', () => {
    it('leads to where the astrolabe is made, with the concelho, and focuses it', async () => {
      await open('/aprender?place=faro');
      const link = get<HTMLAnchorElement>('app-outside-band a');
      expect(text(link)).toBe('Cria o teu astrolábio grátis');
      expect(link.getAttribute('href')).toBe('/?place=faro#create');

      await click(link);

      expect(url()).toBe('/?place=faro#create');
      expect(document.activeElement).toBe(get('#create'));
    });
  });

  describe('dragging', () => {
    /** A frame of 192 by 222 pixels, one for each millimetre, so that the pin is at (96, 126). */
    function measure(): void {
      vi.spyOn(get('app-astrolabe-stage .view'), 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 192, 222),
      );
    }

    function pointer(
      target: EventTarget,
      type: string,
      at: number,
      { pointerId = 7, isPrimary = true } = {},
    ): void {
      // The direction from the pin, in degrees anticlockwise, 80 pixels away.
      const clientX = 96 + 80 * Math.cos((at * Math.PI) / 180);
      const clientY = 126 - 80 * Math.sin((at * Math.PI) / 180);
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          clientX,
          clientY,
          pointerId,
          isPrimary,
        }),
      );
    }

    async function front(): Promise<HTMLElement> {
      await open('/aprender?lesson=3');
      await step(4);
      measure();
      return get('.hit.bar');
    }

    const rule = () => Number(slider('rule').value);
    const moved = async () => fixture.whenStable();

    it('captures the pointer and turns the rule around the pin', async () => {
      const bar = await front();
      const capture = vi.fn();
      bar.setPointerCapture = capture;

      pointer(bar, 'pointerdown', 0);
      // A quarter turn anticlockwise is six hours earlier.
      pointer(bar, 'pointermove', 90);
      pointer(bar, 'pointerup', 90);
      await moved();

      expect(capture).toHaveBeenCalledWith(7);
      expect(rule()).toBe(6 * 60);
      expect(get<HTMLImageElement>('img.rule').style.rotate).toBe('-180deg');
    });

    it('goes on across the left of the pin, and around the whole circle', async () => {
      const bar = await front();

      pointer(bar, 'pointerdown', 170);
      pointer(bar, 'pointermove', 190);
      await moved();
      expect(rule()).toBe(12 * 60 - 80);

      for (const at of [280, 370, 460, 530]) pointer(bar, 'pointermove', at);
      await moved();
      expect(rule()).toBe(12 * 60);
    });

    it.each(['pointerup', 'pointercancel', 'lostpointercapture'])(
      'does not turn after %s',
      async (end) => {
        const bar = await front();

        pointer(bar, 'pointerdown', 0);
        pointer(bar, end, 0);
        pointer(bar, 'pointermove', 90);
        await moved();

        expect(rule()).toBe(12 * 60);
      },
    );

    it('does not turn with another pointer', async () => {
      const bar = await front();

      pointer(bar, 'pointerdown', 0);
      pointer(bar, 'pointermove', 90, { pointerId: 8 });
      await moved();

      expect(rule()).toBe(12 * 60);
    });

    it('ignores a pointer that is not the first one down', async () => {
      const bar = await front();

      pointer(bar, 'pointerdown', 0, { pointerId: 8, isPrimary: false });
      pointer(bar, 'pointermove', 90, { pointerId: 8, isPrimary: false });
      await moved();

      expect(rule()).toBe(12 * 60);
    });

    it('drops the drag when a second pointer lands anywhere', async () => {
      const bar = await front();

      pointer(bar, 'pointerdown', 0);
      pointer(document.body, 'pointerdown', 0, { pointerId: 8, isPrimary: false });
      pointer(bar, 'pointermove', 90);
      await moved();

      expect(rule()).toBe(12 * 60);
    });
  });

  describe('layout of a lesson', () => {
    it('has the question, the buttons and the readings in one panel after the drawing', async () => {
      await open('/aprender?lesson=3');

      const order = [
        ...page.querySelectorAll(
          '.board > .instruction, .board > .instrument, .board > .controls, .board > .panel',
        ),
      ].map((each) => each.className.split(' ')[0]);
      expect(order).toEqual(['instruction', 'instrument', 'controls', 'panel']);
      expect([...get('.panel').children].map((each) => each.className || each.localName)).toEqual([
        'app-practice-box',
        'next',
        'reading',
      ]);
    });

    it('starts the side title at the top of the section', async () => {
      await open();

      expect(get('.sheet > .side').classList).toContain('start');
    });

    it('goes to the start of the lesson when another is chosen', async () => {
      await open();
      const scroll = vi.fn();
      get('section.sheet').scrollIntoView = scroll;

      await click(get('app-lesson-path a[href*="lesson=3"]'));

      expect(scroll).toHaveBeenCalledWith({ block: 'start' });
      expect(document.activeElement).toBe(get('#lesson-title'));
    });

    it('says what comes before the lesson in step 1 only, with the hours folded', async () => {
      await open('/aprender?lesson=3');

      const hours = get<HTMLDetailsElement>('.before details');
      expect(hours.open).toBe(false);
      expect(text(hours.querySelector('summary')!)).toBe('Quando medir?');
      expect(text(hours)).toContain('De novembro a janeiro, deixa duas horas e meia.');
      const card = [...page.querySelectorAll('.before > p')].map(text).join(' ');
      expect(card).toContain('Tens a aranha de cartolina?');

      await step(2);
      expect(page.querySelector('.before')).toBeNull();
      expect(text(get('.instruction .sun-warning'))).toContain(SUN_WARNING);
    });

    it('gives the hint of the current step only', async () => {
      await open('/aprender?lesson=3');
      await step(2);

      expect(texts('app-lesson-steps .short')).toEqual([
        'No verso, põe a alidade na data de hoje.',
      ]);
    });

    it('has no button of the steps while the list of concelhos loads', async () => {
      await TestBed.inject(Router).navigateByUrl('/aprender');
      fixture = TestBed.createComponent(App);
      page = fixture.nativeElement;
      TestBed.tick();

      expect(page.querySelector('app-lesson-steps ol')).toBeNull();
      expect(page.querySelector('.next .primary')).toBeNull();
    });

    it('leads from the last step of lesson 3 to the work outdoors', async () => {
      await open('/aprender?lesson=3&place=faro');
      await step(5);

      const link = get<HTMLAnchorElement>('.next a.primary');
      expect(text(link)).toBe('Agora lá fora');
      expect(link.getAttribute('href')).toBe('/aprender?place=faro&lesson=3&step=5#outside');
      expect(get('#outside').getAttribute('tabindex')).toBe('-1');

      await click(link);
      expect(url()).toBe('/aprender?place=faro&lesson=3&step=5#outside');
      expect(text(get('.detail .count'))).toBe('Lição 3 · passo 5 de 5');
    });

    it('names the two sights in the legend, and keeps the dot for the Sun and the light', async () => {
      await open('/aprender?lesson=3');

      expect(texts('.legend .key')).toEqual(['Luz do Sol', 'Mira «Orifício»', 'Mira «Alvo»']);
      // The ring of the hole has nothing in it: the ring with a dot is the Sun's place.
      expect(page.querySelectorAll('.rays circle.light')).toHaveLength(1);
      expect(get('.rays .halo').getAttribute('cx')).toBe('60');
    });
  });

  describe('buttons beside the sliders', () => {
    const press = (name: string) => click(get(`button[aria-label="${name}"]`));

    it('moves the rule by one minute, both ways', async () => {
      await open('/aprender?lesson=3');
      await step(5);
      const before = Number(slider('rule').value);

      await press('Régua: um pouco para a frente');
      expect(Number(slider('rule').value)).toBe(before + 1);
      await press('Régua: um pouco para trás');
      await press('Régua: um pouco para trás');
      expect(Number(slider('rule').value)).toBe(before - 1);
    });

    it('moves the rete by half a degree', async () => {
      await open('/aprender?lesson=3');
      await step(3);
      await slide('rete', 20);
      const before = Number(slider('rete').value);

      await press('Aranha: um pouco para a frente');

      expect(Number(slider('rete').value) - before).toBeCloseTo(0.5, 6);
    });

    it('moves the alidade by half a degree and the date by a day', async () => {
      await open('/aprender?lesson=3');

      await press('Alidade: um pouco para trás');
      expect(slider('alidade').value).toBe('359.5');
      await press('Alidade: um pouco para a frente');
      expect(slider('alidade').value).toBe('0');

      const day = Number(slider('day').value);
      await press('Data: um pouco para a frente');
      expect(Number(slider('day').value)).toBe(day + 1);
    });
  });

  describe('magnifying', () => {
    const view = () => get('app-astrolabe-stage .view');
    const zoomButton = () => get<HTMLButtonElement>('button.zoom');

    it('magnifies on the tip that is read, and shows all again', async () => {
      await open('/aprender?lesson=3');
      expect(text(zoomButton())).toBe('Ampliar');

      await click(zoomButton());
      expect(view().classList).toContain('zoomed');
      expect(text(zoomButton())).toBe('Ver tudo');
      const before = view().style.getPropertyValue('--y');

      // The view follows the tip as the alidade turns.
      await slide('alidade', 60);
      expect(view().style.getPropertyValue('--y')).not.toBe(before);

      await click(zoomButton());
      expect(view().classList).not.toContain('zoomed');
    });

    it('turns by the right angle when magnified, and holds the view while dragging', async () => {
      await open('/aprender?lesson=3');
      await step(4);
      await click(zoomButton());
      // Twice the size, moved: the pin is at (-8, 152).
      vi.spyOn(view(), 'getBoundingClientRect').mockReturnValue(new DOMRect(-200, -100, 384, 444));
      await slide('rule', 12 * 60);
      const held = view().style.getPropertyValue('--x');
      const bar = get('.hit.bar');
      const pointer = (type: string, clientX: number, clientY: number) =>
        bar.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            button: 0,
            clientX,
            clientY,
            pointerId: 7,
            isPrimary: true,
          }),
        );

      pointer('pointerdown', 92, 152);
      pointer('pointermove', -8, 52);
      await fixture.whenStable();

      expect(slider('rule').value).toBe(String(6 * 60));
      expect(view().style.getPropertyValue('--x')).toBe(held);

      pointer('pointerup', -8, 52);
      await fixture.whenStable();
      expect(view().style.getPropertyValue('--x')).not.toBe(held);
    });
  });

  describe('where the magnified view looks', () => {
    /** The point looked at, in fractions of the frame from its top left corner. */
    const at = () => ({
      x: parseFloat(view().style.getPropertyValue('--x')) / 100,
      y: parseFloat(view().style.getPropertyValue('--y')) / 100,
    });
    const view = () => get('app-astrolabe-stage .view');
    const zoom = () => click(get<HTMLButtonElement>('button.zoom'));
    const side = (value: 'front' | 'back') => click(get(`input[name="side"][value="${value}"]`));
    /** 11 August: the end of the alidade on the date is below, on the left. */
    const AUGUST = 222;
    const onTheDate = () => {
      expect(at().x).toBeLessThan(0.3);
      expect(at().y).toBeGreaterThan(0.75);
    };

    it('follows the date tip when the date is moved by its slider', async () => {
      await open('/aprender?lesson=3');
      await zoom();

      await slide('day', AUGUST);

      onTheDate();
    });

    it('follows the date tip when the date is moved by its buttons', async () => {
      await open('/aprender?lesson=3');
      await slide('day', AUGUST - 1);
      await zoom();

      await click(get('[aria-label="Data: um pouco para a frente"]'));

      onTheDate();
    });

    it('follows the date tip in the sky of a night', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2027-08-11T23:30:00Z'));
      await open('/aprender?lesson=3&place=porto');

      await click(button('Agora'));
      await side('back');
      await zoom();

      onTheDate();
    });

    it('goes back to the raised end once the alidade is moved by hand', async () => {
      await open('/aprender?lesson=3');
      await zoom();
      await slide('day', AUGUST);

      // Past half a turn: the other end is up.
      await slide('alidade', 210);

      expect(at().x).toBeGreaterThan(0.75);
      expect(at().y).toBeLessThan(0.5);
    });

    it('follows the rule once it is moved, until the rete or the clock takes over', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      // About 17:00 solar in Porto, in June.
      vi.setSystemTime(new Date('2027-06-21T17:35:00Z'));
      await open('/aprender?lesson=3&place=porto');
      await click(button('Agora'));
      await side('front');
      await zoom();
      const sun = at();
      // The top of the hour ring, at noon: 86 mm above the pin.
      const noon = () => {
        expect(at().x).toBeCloseTo(0.5, 2);
        expect(at().y).toBeCloseTo((126 - 86) / 222, 2);
      };

      await slide('rule', 12 * 60);
      noon();

      await slide('rete', 60);
      expect(at().y).toBeGreaterThan(0.3);

      await slide('rule', 12 * 60);
      noon();
      await click(button('Agora'));
      expect(at()).toEqual(sun);
    });
  });

  describe('the − and + buttons', () => {
    const said = () => text(get('app-astrolabe-controls [role="status"]'));
    const press = (name: string) => click(get(`app-astrolabe-controls [aria-label="${name}"]`));
    const value = (id: string) => slider(id).getAttribute('aria-valuetext')!;

    it('says what the slider of the part reads, and nothing before', async () => {
      await open('/aprender?lesson=3');
      expect(said()).toBe('');

      await press('Alidade: um pouco para a frente');
      expect(said()).toBe(value('alidade'));
      await press('Data: um pouco para trás');
      expect(said()).toBe(value('day'));

      await click(get('input[name="side"][value="front"]'));
      await press('Régua: um pouco para a frente');
      expect(said()).toBe(value('rule'));
      await press('Aranha: um pouco para trás');
      expect(said()).toBe(value('rete'));
    });

    it('falls silent when what it said is no longer so', async () => {
      await open('/aprender?lesson=3');

      await press('Alidade: um pouco para a frente');
      await slide('alidade', 40);
      expect(said()).toBe('');

      await press('Alidade: um pouco para a frente');
      await step(2);
      expect(said()).toBe('');

      await press('Alidade: um pouco para a frente');
      await click(get('input[name="side"][value="front"]'));
      expect(said()).toBe('');
    });
  });
});
