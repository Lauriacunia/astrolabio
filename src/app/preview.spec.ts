import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { App } from './app';
import { SUN_WARNING } from './astrolabe/data/page-text';
import type { Municipality } from './astrolabe/data/types';
import { PdfDownload } from './pdf-download';
import { PreviewBuilder } from './preview/preview-builder';

const FAILURE = 'Não deu para mostrar o desenho. Podes descarregar o PDF na mesma.';

describe('preview', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;
  const pdf = { create: vi.fn(), save: vi.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PdfDownload, useValue: pdf }],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    pdf.create.mockReset();
    pdf.save.mockReset();
  });

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  async function open(url = '/'): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    await fixture.whenStable();
    await settle();
  }

  const get = <T extends Element = HTMLElement>(selector: string): T =>
    page.querySelector<T>(selector)!;
  const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();
  const hero = () => page.querySelector<HTMLImageElement>('app-hero-visual img');
  /** The text alternative of the hero drawing, which names what is drawn. */
  const named = () => hero()!.alt;
  const svgOf = (image: Element) => decodeURIComponent(image.getAttribute('src')!.split(',')[1]);
  const fact = (label: string) =>
    [...page.querySelectorAll('app-your-astrolabe dl div')]
      .map((row) => [text(row.querySelector('dt')!), text(row.querySelector('dd')!)])
      .find(([name]) => name === label)?.[1];

  async function choose(slug: string): Promise<void> {
    const select = get<HTMLSelectElement>('select');
    select.value = slug;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    await settle();
  }

  describe('drawings', () => {
    it('shows Porto as a named example, without choosing it', async () => {
      await open();

      expect(named()).toBe(
        'Astrolábio montado (exemplo: Porto): a placa, com a aranha e a régua por cima.',
      );
      expect(text(get('app-your-astrolabe .place'))).toContain('Exemplo: Porto');
      expect(svgOf(hero()!)).toContain('41,15° N');
      expect(get<HTMLSelectElement>('select').value).toBe('');
      expect(TestBed.inject(Router).url).toBe('/');
      expect(get('.download').classList).toContain('unavailable');
    });

    it('still warns and makes no PDF when only the example is shown', async () => {
      await open();

      get<HTMLButtonElement>('.download').click();
      await fixture.whenStable();

      expect(page.querySelector('#place-warning')).not.toBeNull();
      expect(pdf.create).not.toHaveBeenCalled();
    });

    it('follows the chosen municipality, and returns to the example when cleared', async () => {
      await open();

      await choose('funchal');

      expect(named()).toContain('(Funchal)');
      expect(text(get('app-your-astrolabe .lead'))).toContain('a sede do teu concelho');
      expect(svgOf(hero()!)).toContain('>Funchal<');
      expect(svgOf(get('app-your-astrolabe img'))).toContain('>Funchal<');

      await choose('');

      expect(named()).toContain('(exemplo: Porto)');
      expect(text(get('app-your-astrolabe .lead'))).toContain('isto é só um exemplo');
    });

    it('gives the numbers of the municipality, from the geometry', async () => {
      await open('/?place=porto');

      expect(fact('Latitude')).toBe('41,15° N');
      expect(fact('Longitude')).toBe('8,61° O');
      expect(fact('Raio da placa')).toBe('85 mm');
      expect(fact('Diâmetro do corpo')).toBe('190 mm');
      // Reference values of docs/plan.md for 41.15°: 84.79 mm and 25.34 mm.
      expect(fact('Raio do horizonte')).toBe('84,8 mm');
      expect(fact('Do centro ao zénite')).toBe('25,3 mm');
    });

    it('puts the zenith callout on the zenith of the drawing', async () => {
      await open('/?place=porto');

      const zenith = [...page.querySelectorAll<HTMLElement>('.callouts li')].find(
        (item) => text(item) === 'Zénite',
      )!;

      // The pin is 15 mm below the middle of a drawing 222 mm high, and the zenith 25.34 mm up.
      expect(parseFloat(zenith.style.getPropertyValue('--x'))).toBeCloseTo(50, 5);
      expect(parseFloat(zenith.style.getPropertyValue('--y'))).toBeCloseTo(
        ((111 + 15 - 25.34) / 222) * 100,
        1,
      );
    });

    it('draws each part with a short text alternative', async () => {
      await open();

      const parts = [...page.querySelectorAll('app-parts-section li')];

      expect(parts.map((part) => text(part.querySelector('h3')!))).toEqual([
        'Régua',
        'Aranha A',
        'Aranha B',
        'Frente',
        'Verso',
        'Alidade',
      ]);
      for (const part of parts) {
        const image = part.querySelector('img')!;
        expect(image.alt).toBe(`Desenho da peça: ${text(part.querySelector('h3')!)}`);
        expect(svgOf(image)).toMatch(/^<svg /);
      }
    });

    it('draws in the colour of its background, never in the black of the PDF', async () => {
      await open();

      for (const image of page.querySelectorAll('img')) {
        expect(svgOf(image)).not.toContain('"#000"');
      }
    });

    it('gives the same star numbers to the facts and to the paper rete', async () => {
      await open();

      const paper = fact('Estrelas na aranha B')!;

      expect(Number(paper)).toBeGreaterThan(0);
      expect(Number(fact('Estrelas na aranha A'))).toBeGreaterThan(Number(paper));
      expect(text(get('app-make-section .retes'))).toContain(`${paper} estrelas brilhantes`);
    });
  });

  describe('failure and delay', () => {
    /** Each request waits to be answered by the test, with a real drawing or an error. */
    async function held() {
      const real = TestBed.inject(PreviewBuilder);
      const build = real.build.bind(real);
      const requests: { slug: string; answer: () => Promise<void>; fail: () => void }[] = [];
      vi.spyOn(real, 'build').mockImplementation(
        (municipality: Municipality) =>
          new Promise((resolve, reject) => {
            requests.push({
              slug: municipality.slug,
              answer: async () => resolve(await build(municipality, new AbortController().signal)),
              fail: () => reject(new Error('offline')),
            });
          }),
      );
      return requests;
    }

    /** Without `whenStable`, which would wait for the request that is held. */
    async function turn(): Promise<void> {
      await new Promise((resolve) => setTimeout(resolve, 20));
      TestBed.tick();
    }

    async function start(url: string): Promise<void> {
      await TestBed.inject(Router).navigateByUrl(url);
      fixture = TestBed.createComponent(App);
      page = fixture.nativeElement;
      TestBed.tick();
      await turn();
    }

    async function pick(slug: string): Promise<void> {
      await TestBed.inject(Router).navigateByUrl(`/?place=${slug}`);
      await turn();
    }

    it('keeps the page and the download working when the drawing fails', async () => {
      const requests = await held();
      pdf.create.mockResolvedValue(new Blob(['%PDF']));
      await start('/?place=porto');

      requests[0].fail();
      await settle();

      expect(hero()).toBeNull();
      expect(text(get('app-hero-visual'))).toContain(FAILURE);
      expect(page.querySelectorAll('app-parts-section li')).toHaveLength(6);

      get<HTMLButtonElement>('.download').click();
      await settle();

      expect(pdf.save).toHaveBeenCalledWith(expect.any(Blob), 'astrolabio-porto.pdf');
    });

    it('tries again with the next municipality after a failure', async () => {
      const requests = await held();
      await start('/?place=porto');
      requests[0].fail();
      await turn();

      await pick('evora');
      await requests[1].answer();
      await settle();

      expect(named()).toContain('(Évora)');
      expect(text(page)).not.toContain(FAILURE);
    });

    it('ignores a drawing that arrives after another municipality was chosen', async () => {
      const requests = await held();
      await start('/?place=porto');
      await pick('evora');
      await pick('funchal');
      expect(requests.map(({ slug }) => slug)).toEqual(['porto', 'evora', 'funchal']);

      await requests[2].answer();
      await turn();
      await requests[1].answer();
      await requests[0].answer();
      await settle();

      expect(named()).toContain('(Funchal)');
      expect(svgOf(hero()!)).toContain('>Funchal<');
    });

    it('keeps the last drawing, under its own name, while the next one is made', async () => {
      const requests = await held();
      await start('/?place=porto');
      await requests[0].answer();
      await turn();

      await pick('evora');

      expect(named()).toContain('Porto');
      expect(get('app-hero-visual figure').getAttribute('aria-busy')).toBe('true');

      await requests[1].answer();
      await settle();

      expect(named()).toContain('(Évora)');
      expect(get('app-hero-visual figure').getAttribute('aria-busy')).toBe('false');
    });
  });

  describe('texts', () => {
    it('orders the sections and headings as the plan does, with no level skipped', async () => {
      await open();

      expect([...page.querySelectorAll('main h2')].map(text)).toEqual([
        'Cria o teu astrolábio grátis',
        'O teu astrolábio',
        'As peças',
        'Como fazer',
      ]);
      const levels = [...page.querySelectorAll('h1, h2, h3, h4')].map((h) => Number(h.tagName[1]));
      expect(levels[0]).toBe(1);
      expect(levels.every((level, i) => i === 0 || level <= levels[i - 1] + 1)).toBe(true);
    });

    it('puts the drawing before the selector and the button', async () => {
      await open();

      const follows = get('app-hero-visual').compareDocumentPosition(get('select'));

      expect(follows & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('gives its own short materials and steps, with the Sun warning', async () => {
      await open();
      const make = text(get('app-make-section'));

      expect(make).toContain(SUN_WARNING);
      expect(make).toContain('1 atache');
      expect(make).toContain('Ferramentas: tesoura');
      expect(make).not.toContain('**');
      expect(page.querySelectorAll('app-make-section ol li')).toHaveLength(9);
      expect(make).toContain('Vê o máximo que a tua impressora aceita');
      expect(make).toContain('Recorta o corpo (trabalho para um adulto)');
      expect(make).toContain('Recortar 11 aberturas');
      expect(make).toContain('E depois? O astrolábio dá a hora solar');
    });
  });
});
