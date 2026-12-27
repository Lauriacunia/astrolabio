import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { App } from './app';
import type { Municipality } from './astrolabe/data/types';
import { PdfDownload } from './pdf-download';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;
  let pdf: { create: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn> };
  const file = new Blob(['%PDF']);

  async function open(url = '/'): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => {
    pdf = { create: vi.fn().mockResolvedValue(file), save: vi.fn() };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PdfDownload, useValue: pdf }],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  const get = <T extends HTMLElement = HTMLElement>(selector: string): T =>
    page.querySelector<T>(selector)!;
  const select = () => get<HTMLSelectElement>('select');
  const button = () => get<HTMLButtonElement>('.download');
  const status = () => get('[role="status"]').textContent!.trim();
  const optionTexts = () => [...select().options].map((o) => o.textContent!.trim());
  const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();

  async function search(value: string): Promise<void> {
    const box = get<HTMLInputElement>('input[type="search"]');
    box.value = value;
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function choose(slug: string): Promise<void> {
    select().value = slug;
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function click(element: HTMLElement): Promise<void> {
    element.click();
    await fixture.whenStable();
  }

  it('names the project, with a single main heading inside the main landmark', async () => {
    await open();

    expect(get('header').textContent).toContain('Astrolabio');
    expect(page.querySelectorAll('h1').length).toBe(1);
    expect(get('h1').closest('main')).not.toBeNull();
  });

  describe('selector', () => {
    it('offers the 308 municipalities with their district or island, none chosen', async () => {
      await open();

      expect(select().labels[0].textContent).toBe('Concelho');
      expect(select().options).toHaveLength(309);
      expect(select().value).toBe('');
      expect(optionTexts()).toContain('Lagoa (Faro)');
      expect(optionTexts()).toContain('Lagoa (São Miguel)');
    });

    it('lists them in Portuguese alphabetical order', async () => {
      await open();

      const names = optionTexts();

      expect(names.indexOf('Évora (Évora)')).toBeLessThan(names.indexOf('Fafe (Braga)'));
    });

    it.each(['evora', 'ÉVORA', '  Évora '])(
      'finds Évora when searching for "%s"',
      async (typed) => {
        await open();

        await search(typed);

        expect(optionTexts()).toEqual(['Escolha um concelho', 'Évora (Évora)']);
        expect(text(get('#found'))).toBe('1 concelho');
      },
    );

    it('says when nothing is found, and keeps the chosen municipality', async () => {
      await open('/?place=porto');

      await search('xyz');

      expect(text(get('#found'))).toBe('Nenhum concelho encontrado');
      expect(select().value).toBe('porto');
      expect(select().options).toHaveLength(2);
    });

    it('restores the municipality from the address', async () => {
      await open('/?place=porto');

      expect(select().value).toBe('porto');
    });

    it('keeps the choice in the address, and takes it out when cleared', async () => {
      await open();
      const router = TestBed.inject(Router);

      await choose('evora');
      expect(router.url).toBe('/?place=evora');

      await choose('');
      expect(router.url).toBe('/');
    });

    it('chooses nothing for an unknown municipality', async () => {
      await open('/?place=atlantida');

      expect(select().value).toBe('');
      expect(button().getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('download', () => {
    it('does nothing until a municipality is chosen', async () => {
      await open();

      await click(button());

      expect(button().getAttribute('aria-disabled')).toBe('true');
      expect(pdf.create).not.toHaveBeenCalled();
    });

    it('saves the PDF of the chosen municipality under its slug', async () => {
      await open('/?place=porto');

      await click(button());

      expect(pdf.create).toHaveBeenCalledWith(
        expect.objectContaining<Partial<Municipality>>({ name: 'Porto', latitude: 41.1485 }),
      );
      expect(pdf.save).toHaveBeenCalledWith(file, 'astrolabio-porto.pdf');
      expect(status()).toBe('PDF pronto: astrolabio-porto.pdf');
    });

    it('announces that it is working, and ignores another click', async () => {
      let finish!: (value: Blob) => void;
      pdf.create.mockReturnValue(new Promise<Blob>((resolve) => (finish = resolve)));
      await open('/?place=porto');

      await click(button());
      await click(button());

      expect(text(button())).toBe('A gerar…');
      expect(status()).toBe('A gerar o PDF…');
      expect(pdf.create).toHaveBeenCalledTimes(1);

      finish(file);
      // Lets the component's code after the promise run.
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect(text(button())).toBe('Descarregar PDF');
    });

    it('explains a failure and tries again', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      pdf.create.mockRejectedValueOnce(new Error('offline'));
      await open('/?place=porto');

      await click(button());

      expect(get('[role="alert"]').textContent).toContain('Não foi possível gerar o PDF');
      expect(pdf.save).not.toHaveBeenCalled();

      await click(get('[role="alert"] button'));

      expect(page.querySelector('[role="alert"]')).toBeNull();
      expect(pdf.save).toHaveBeenCalledWith(file, 'astrolabio-porto.pdf');
    });

    it('drops the message of one municipality when another is chosen', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      pdf.create.mockRejectedValue(new Error('offline'));
      await open('/?place=porto');
      await click(button());

      await choose('evora');

      expect(page.querySelector('[role="alert"]')).toBeNull();
    });

    it('shows the print settings beside the button', async () => {
      await open();

      const settings = text(get('section'));

      for (const wanted of ['A4', '100 %', 'Margens: nenhuma', '100 mm']) {
        expect(settings).toContain(wanted);
      }
    });
  });

  describe('footer', () => {
    it('names the author and links to the profiles with visible text', async () => {
      await open();

      const links = [...page.querySelectorAll<HTMLAnchorElement>('footer ul a')];

      expect(get('footer').textContent).toContain('Site construído por Laura Acuña');
      expect(links.map((link) => [text(link), link.getAttribute('href')])).toEqual([
        ['GitHub', 'https://github.com/Lauriacunia'],
        ['LinkedIn', 'https://www.linkedin.com/in/lauriacunia'],
      ]);
    });

    it('shows the whole notice', async () => {
      await open();

      expect(text(get('.notice'))).toBe(
        'Projeto educativo e sem fins lucrativos. Este site foi construído com recurso a inteligência artificial (IA), pelo que pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não use este astrolábio para navegação nem para decisões de segurança. Nunca olhe diretamente para o Sol, nem através das miras.',
      );
    });

    it('credits the data sources as worded in the plan, with links', async () => {
      await open();

      expect(text(get('.credits'))).toBe(
        'Fontes dos dados: municípios, Direção-Geral do Território (DGT), CAOP, CC BY 4.0, adaptado. Coordenadas das sedes de concelho: GeoNames, CC BY 4.0, adaptado, e Wikidata, CC0. Nomes das estrelas: IAU Working Group on Star Names, CC BY. Dados das estrelas: Hipparcos (ESA 1997; van Leeuwen 2007) e Bright Star Catalogue, via VizieR, CDS, Estrasburgo.',
      );
      expect([...page.querySelectorAll('.credits a')].map((a) => text(a))).toEqual([
        'CAOP',
        'CC BY 4.0',
        'GeoNames',
        'CC BY 4.0',
        'Wikidata',
        'CC0',
        'IAU Working Group on Star Names',
        'van Leeuwen 2007',
        'VizieR',
      ]);
    });
  });
});
