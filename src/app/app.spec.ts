import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { App } from './app';
import { routes } from './app.routes';
import type { Municipality } from './astrolabe/data/types';
import { PdfDownload } from './pdf-download';
import { VIEWER_LOADER } from './viewer-loader';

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
      providers: [provideRouter(routes), { provide: PdfDownload, useValue: pdf }],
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
  const ready = (slug: string) =>
    `Já está! O teu PDF chama-se astrolabio-${slug}.pdf. Antes de o imprimires, vê as definições aqui em baixo.`;

  async function choose(slug: string): Promise<void> {
    select().value = slug;
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function click(element: HTMLElement): Promise<void> {
    element.click();
    await fixture.whenStable();
  }

  it('has a single main heading inside the main landmark', async () => {
    await open();

    expect(page.querySelectorAll('h1').length).toBe(1);
    expect(get('h1').closest('main')).not.toBeNull();
  });

  describe('brand', () => {
    it('names the project in one link to the top, beside a mark that is not read', async () => {
      await open();

      const links = [...page.querySelectorAll<HTMLAnchorElement>('header a.brand')];

      expect(links).toHaveLength(1);
      expect(text(links[0])).toBe('Astrolab');
      expect(links[0].getAttribute('href')).toBe('#top');
      expect(links[0].querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    });

    // With `<base href="/">`, a bare `#top` would lead to `/` and lose the municipality.
    it('keeps the municipality in the link to the top', async () => {
      await open('/?place=porto');

      expect(get('header a').getAttribute('href')).toBe('?place=porto#top');
    });

    it('closes the page with the name, large, as text', async () => {
      await open();

      expect(text(get('footer .word'))).toBe('Astrolab');
    });

    it('has the link to the lessons in the header, with no municipality', async () => {
      await open();

      const links = [...page.querySelectorAll<HTMLAnchorElement>('header a')];

      expect(links.map((link) => [text(link), link.getAttribute('href')])).toEqual([
        ['Astrolab', '#top'],
        ['Aprende', '/aprender'],
      ]);
      expect(get('header .learn').hasAttribute('aria-current')).toBe(false);
    });

    it('keeps the municipality in the link to the lessons', async () => {
      await open('/?place=funchal');

      expect(get('header .learn').getAttribute('href')).toBe('/aprender?place=funchal');

      await choose('evora');
      expect(get('header .learn').getAttribute('href')).toBe('/aprender?place=evora');
    });
  });

  describe('first screen', () => {
    it('has the title in three lines, the description, the label and the astrolabe', async () => {
      await open();
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect([...page.querySelectorAll('h1 span')].map(text)).toEqual([
        'Constrói',
        'o teu',
        'astrolábio',
      ]);
      expect(text(get('.hero .intro'))).toBe(
        'Que horas são? Pergunta às estrelas. Um astrolábio é um mapa do céu que roda e te dá as horas, de dia e de noite. Imprime o teu, grátis.',
      );
      expect(text(get('.hero .country'))).toBe('Portugal');
      expect(page.querySelector('.hero app-hero-visual img')).not.toBeNull();
      expect(get('.hero .leader').getAttribute('aria-hidden')).toBe('true');
    });

    it('leaves the choice, the download and the settings to the next block', async () => {
      await open();

      expect(
        page.querySelector('.hero :is(select, button, input, app-print-settings, figcaption)'),
      ).toBeNull();
      expect(text(get('.hero'))).not.toContain('Latitude');
    });

    it('comes before the create block, and then the other sections', async () => {
      await open();

      expect(
        [...get('app-home-page').children].map((child) => child.classList[0] ?? child.localName),
      ).toEqual(['hero', 'create', 'app-your-astrolabe', 'app-parts-section', 'app-make-section']);
      expect(
        [
          ...get('.create').querySelectorAll('h2, p.lead, select, .download, app-print-settings'),
        ].map((element) => element.localName),
      ).toEqual(['h2', 'p', 'select', 'button', 'app-print-settings']);
      expect(text(get('.create h2'))).toBe('Cria o teu astrolábio grátis');
    });
  });

  describe('informal copy', () => {
    const FORMAL =
      /\b(Construa|Escolha|Descarregue|Imprima|Recorte|Cole|Confirme|confirme|Aguarde|Verifique|recarregue|selecione|Faça|Veja|Use só|Não use|o seu|a sua|os seus|as suas|Pode descarregar)(?![\p{L}])/u;

    it.each(['/', '/?place=porto'])('has no formal form anywhere at %s', async (url) => {
      await open(url);
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
      await click(button());

      const written = [
        text(page),
        ...[...page.querySelectorAll('img[alt], [aria-label]')].map(
          (element) => element.getAttribute('alt') ?? element.getAttribute('aria-label'),
        ),
      ].join(' ');

      expect(written).not.toMatch(FORMAL);
    });

    it('has one exclamation mark, in the message that the PDF is ready', async () => {
      await open('/?place=porto');
      expect(text(page)).not.toContain('!');

      await click(button());

      expect(text(page).match(/!/g)).toHaveLength(1);
      expect(status()).toContain('Já está!');
    });
  });

  describe('selector', () => {
    it('offers the 308 municipalities with their district or island, none chosen', async () => {
      await open();

      expect(select().labels[0].textContent).toBe('O teu concelho');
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
      expect(button().classList).toContain('unavailable');
    });
  });

  describe('list of municipalities', () => {
    /** Makes the first sort of the list throw, which is how its loading can fail here. */
    function failFirstLoad(): void {
      vi.spyOn(Intl.Collator.prototype, 'compare', 'get').mockImplementationOnce(() => {
        throw new Error('offline');
      });
    }

    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };

    it('says that it did not load, and loads it on a second try', async () => {
      failFirstLoad();
      await open('/?place=porto');
      expect(get('[role="alert"]').textContent).toContain('lista de concelhos');
      expect(text(get('[role="alert"] p'))).toContain('Se continuar a falhar, recarrega a página.');
      expect(select().options).toHaveLength(1);

      await click(get('[role="alert"] button'));
      await settle();

      expect(page.querySelector('[role="alert"]')).toBeNull();
      expect(select().value).toBe('porto');
    });

    it('leaves no room for the exploded view without a list to draw from', async () => {
      TestBed.overrideProvider(VIEWER_LOADER, {
        useValue: { supported: () => true, load: () => new Promise(() => undefined) },
      });
      failFirstLoad();
      await open();

      const view = get('app-exploded-view');
      expect(view.classList).toContain('absent');
      expect(view.children).toHaveLength(0);

      await click(get('[role="alert"] button'));
      await settle();

      expect(view.querySelector('.stage ul')).not.toBeNull();
    });

    // The retry button removes itself, so the focus must go somewhere first.
    it('keeps the focus in the page when the list is tried again', async () => {
      failFirstLoad();
      await open();
      const retry = get<HTMLButtonElement>('[role="alert"] button');
      retry.focus();
      expect(document.activeElement).toBe(retry);

      await click(retry);
      await settle();

      expect(page.contains(document.activeElement)).toBe(true);
      expect(document.activeElement).toBe(select());
    });
  });

  describe('address', () => {
    it('follows a change of address while the page is open, as with back and forward', async () => {
      await open('/?place=porto');
      const router = TestBed.inject(Router);

      for (const [url, slug] of [
        ['/?place=evora', 'evora'],
        ['/?place=porto', 'porto'],
        ['/?place=', ''],
        ['/?place=funchal', 'funchal'],
        ['/', ''],
      ]) {
        await router.navigateByUrl(url);
        await fixture.whenStable();

        expect(select().value).toBe(slug);
        expect(button().classList.contains('unavailable')).toBe(!slug);
      }
    });
  });

  describe('address in another case', () => {
    it.each(['PORTO', 'Porto'])('reads "%s" and writes the slug in the address', async (typed) => {
      await open(`/?place=${typed}`);
      await fixture.whenStable();

      expect(select().value).toBe('porto');
      expect(TestBed.inject(Router).url).toBe('/?place=porto');
    });

    it('normalises an address that changes while the page is open', async () => {
      await open('/?place=porto');
      const router = TestBed.inject(Router);

      await router.navigateByUrl('/?place=EVORA&x=1');
      await fixture.whenStable();

      expect(select().value).toBe('evora');
      expect(router.url).toBe('/?place=evora&x=1');
    });
  });

  describe('warning without a municipality', () => {
    const warning = () => page.querySelector<HTMLElement>('#place-warning');
    const MESSAGE = 'Falta o concelho. Escolhe um na lista para criares o teu astrolábio.';

    it('is not there before the button is pressed', async () => {
      await open();

      expect(warning()).toBeNull();
      expect(select().hasAttribute('aria-invalid')).toBe(false);
      expect(select().hasAttribute('aria-describedby')).toBe(false);
    });

    it('describes the list, which takes the focus, and is said nowhere else', async () => {
      await open();
      button().focus();

      await click(button());

      expect(text(warning()!)).toBe(MESSAGE);
      expect(select().getAttribute('aria-invalid')).toBe('true');
      expect(select().getAttribute('aria-describedby')).toBe('place-warning');
      expect(document.activeElement).toBe(select());
      expect(warning()!.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
      // No live region: moving the focus announces it, once.
      expect(warning()!.closest('[role="alert"], [role="status"], [aria-live]')).toBeNull();
      expect(status()).toBe('');
      expect(pdf.create).not.toHaveBeenCalled();
    });

    it.each([
      ['the list', () => choose('evora')],
      ['the address', () => TestBed.inject(Router).navigateByUrl('/?place=evora')],
    ])('goes away when a municipality is chosen through %s, for good', async (_, pick) => {
      await open();
      await click(button());

      await pick();
      await fixture.whenStable();

      expect(warning()).toBeNull();
      expect(select().hasAttribute('aria-invalid')).toBe(false);
      expect(select().hasAttribute('aria-describedby')).toBe(false);

      await choose('');
      expect(warning()).toBeNull();
    });

    it('says that the list is still loading, until it has loaded', async () => {
      await TestBed.inject(Router).navigateByUrl('/');
      fixture = TestBed.createComponent(App);
      page = fixture.nativeElement;
      TestBed.tick();

      button().click();
      TestBed.tick();

      expect(status()).toBe('Os concelhos ainda estão a carregar. Espera só um momento.');
      expect(warning()).toBeNull();

      await fixture.whenStable();

      expect(status()).toBe('');
    });

    it('does not ask to choose from a list that did not load', async () => {
      vi.spyOn(Intl.Collator.prototype, 'compare', 'get').mockImplementationOnce(() => {
        throw new Error('offline');
      });
      await open();

      await click(button());

      expect(warning()).toBeNull();
    });
  });

  describe('links between the pages', () => {
    it.each([
      ['/?place=porto', '/?place=porto#create'],
      ['/', '/#create'],
    ])('leads from the introduction of %s to where the astrolabe is made', async (from, to) => {
      // The link is a plain one, which the browser follows: the address is the document's own.
      history.replaceState(null, '', from);
      const base = document.head.appendChild(document.createElement('base'));
      base.href = '/';
      await open(from);
      document.body.append(page);
      const link = get<HTMLAnchorElement>('.intro a');
      expect(text(link)).toBe('Imprime o teu, grátis.');

      await click(link);
      // The browser follows a link in a task of its own.
      await new Promise((resolve) => setTimeout(resolve));

      expect(location.pathname + location.search + location.hash).toBe(to);
      const target = document.getElementById(location.hash.slice(1))!;
      expect(text(target)).toBe('Cria o teu astrolábio grátis');
      expect(target.getAttribute('tabindex')).toBe('-1');

      page.remove();
      base.remove();
      history.replaceState(null, '', '/');
    });

    it('offers lesson 1 once the PDF is saved, outside the message', async () => {
      await open('/?place=porto');
      expect(page.querySelector('.meanwhile')).toBeNull();

      await click(button());

      const link = get<HTMLAnchorElement>('.meanwhile a');
      expect(text(link)).toBe('Enquanto imprimes, conhece o teu astrolábio');
      expect(link.getAttribute('href')).toBe('/aprender?place=porto&lesson=1');
      expect(link.closest('[role="status"], [aria-live]')).toBeNull();
      expect(status()).toBe(ready('porto'));
    });

    it('offers no lesson when the PDF failed', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      pdf.create.mockRejectedValue(new Error('offline'));
      await open('/?place=porto');

      await click(button());

      expect(page.querySelector('.meanwhile')).toBeNull();
    });
  });

  describe('download', () => {
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };

    it('saves the file of the municipality chosen when the button was pressed', async () => {
      let finish!: (value: Blob) => void;
      pdf.create.mockReturnValue(new Promise<Blob>((resolve) => (finish = resolve)));
      await open('/?place=porto');
      await click(button());

      await choose('evora');
      finish(file);
      await settle();

      expect(pdf.create).toHaveBeenCalledTimes(1);
      expect(pdf.create.mock.calls[0][0]).toMatchObject({ slug: 'porto', name: 'Porto' });
      expect(pdf.save).toHaveBeenCalledExactlyOnceWith(file, 'astrolabio-porto.pdf');
      // The status names the file that was made, not the municipality now chosen.
      expect(status()).toBe(ready('porto'));
      expect(text(button())).toBe('Descarregar o PDF');
    });

    it('names the municipality that failed, though another was chosen meanwhile', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      let fail!: (reason: Error) => void;
      pdf.create.mockReturnValueOnce(new Promise<Blob>((_, reject) => (fail = reject)));
      await open('/?place=lagoa-faro');
      await click(button());

      await choose('evora');
      fail(new Error('offline'));
      await settle();

      expect(text(get('[role="alert"] p'))).toContain('criar o PDF (Lagoa, Faro).');

      // Trying again is for the municipality that the message names.
      await click(get('[role="alert"] button'));
      await settle();

      expect(pdf.save).toHaveBeenCalledExactlyOnceWith(file, 'astrolabio-lagoa-faro.pdf');
      expect(select().value).toBe('evora');
    });

    it('tells apart municipalities that share a name', async () => {
      await open();
      const lagoas = [...select().options].filter((o) => o.textContent!.includes('Lagoa ('));
      expect(lagoas).toHaveLength(2);

      for (const { value } of lagoas) {
        await choose(value);
        await click(button());
      }

      const made = pdf.create.mock.calls.map(([m]) => m as Municipality);
      expect(made[0].latitude).not.toBe(made[1].latitude);
      expect(pdf.save.mock.calls.map(([, name]) => name)).toEqual(
        lagoas.map((o) => `astrolabio-${o.value}.pdf`),
      );
    });

    it('keeps the focus on the download button when trying again, and after failing again', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      pdf.create.mockRejectedValue(new Error('offline'));
      await open('/?place=porto');
      await click(button());
      const retry = get<HTMLButtonElement>('[role="alert"] button');
      retry.focus();

      await click(retry);
      await settle();

      expect(document.activeElement).toBe(button());
      expect(pdf.create).toHaveBeenCalledTimes(2);
      expect(get('[role="alert"]').textContent).toContain('Não deu para criar o PDF');
    });

    it('reports a failure to save the file, without claiming that it is ready', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      pdf.save.mockImplementation(() => {
        throw new Error('blocked');
      });
      await open('/?place=porto');

      await click(button());
      await settle();

      expect(get('[role="alert"]').textContent).toContain('Não deu para criar o PDF');
      expect(status()).toBe('');
    });

    it('does nothing until a municipality is chosen', async () => {
      await open();

      await click(button());

      // Greyed by a class, not announced as disabled: pressing it does respond.
      expect(button().classList).toContain('unavailable');
      expect(button().hasAttribute('aria-disabled')).toBe(false);
      expect(pdf.create).not.toHaveBeenCalled();
    });

    it('saves the PDF of the chosen municipality under its slug', async () => {
      await open('/?place=porto');

      await click(button());

      expect(pdf.create).toHaveBeenCalledWith(
        expect.objectContaining<Partial<Municipality>>({ name: 'Porto', latitude: 41.1485 }),
      );
      expect(pdf.save).toHaveBeenCalledWith(file, 'astrolabio-porto.pdf');
      expect(status()).toBe(ready('porto'));
    });

    it('announces that it is working, and ignores another click', async () => {
      let finish!: (value: Blob) => void;
      pdf.create.mockReturnValue(new Promise<Blob>((resolve) => (finish = resolve)));
      await open('/?place=porto');

      await click(button());
      await click(button());

      expect(text(button())).toBe('A criar o PDF…');
      expect(button().getAttribute('aria-disabled')).toBe('true');
      expect(status()).toBe('O teu PDF está a ser criado. Espera um bocadinho.');
      expect(pdf.create).toHaveBeenCalledTimes(1);

      finish(file);
      // Lets the component's code after the promise run.
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect(text(button())).toBe('Descarregar o PDF');
      expect(button().hasAttribute('aria-disabled')).toBe(false);
    });

    it('explains a failure and tries again', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      pdf.create.mockRejectedValueOnce(new Error('offline'));
      await open('/?place=porto');

      await click(button());

      expect(get('[role="alert"]').textContent).toContain('Não deu para criar o PDF');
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

    it('shows the print settings in short under the button, and in full further down', async () => {
      await open();

      const short = get('.create app-print-settings');
      const full = get('app-make-section app-print-settings');

      for (const settings of [short, full]) {
        for (const wanted of ['A4', '100 %', 'ajustar à página', 'Margens: nenhumas', '100 mm']) {
          expect(text(settings)).toContain('só de um lado');
          expect(text(settings)).toContain(wanted);
        }
      }
      expect(short.classList).toContain('compact');
      expect(full.classList).not.toContain('compact');
      expect(text(full)).toContain('Faz um teste:');
      for (const settings of [short, full]) {
        expect(text(settings)).toContain('página 2 (na impressora, escreve 3)');
      }
      expect(
        button().compareDocumentPosition(short) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      // Below the heading of the create block in level.
      expect(short.querySelector('h3')).not.toBeNull();
    });
  });

  describe('notices', () => {
    it('says in the box of rete B, and only there, when the Sun cannot give the time', async () => {
      await open();
      const [film, paper] = [...page.querySelectorAll('app-make-section .rete')].map(text);
      const sentence = 'De 17 de novembro a 25 de janeiro, não dá para ler as horas pelo Sol.';

      expect(paper).toContain(sentence);
      expect(film).not.toContain(sentence);
    });

    it('says after «E depois?» which date to use after midnight', async () => {
      await open();

      expect(text(get('app-make-section'))).toContain(
        'Depois da meia-noite, usa a data em que a noite começou, na alidade e na tabela.',
      );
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

    it('links to the licences of the third-party code', async () => {
      await open();

      const link = get<HTMLAnchorElement>('.licenses a');

      expect(text(link)).toBe('Licenças de terceiros');
      expect(link.getAttribute('href')).toBe('3rdpartylicenses.txt');
    });

    it('shows the whole notice', async () => {
      await open();

      expect(text(get('.notice'))).toBe(
        'Projeto educativo e sem fins lucrativos. Este site foi construído com a ajuda de inteligência artificial (IA), por isso pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não uses este astrolábio para navegação nem para decisões de segurança. Nunca olhes diretamente para o Sol, nem através das miras.',
      );
    });

    it('links the credits to sources and licences listed in docs/data/README.md', async () => {
      await open();

      const addresses = [...page.querySelectorAll('.credits a')].map((a) => a.getAttribute('href'));

      expect(addresses).toEqual([
        'https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted/caop2025_municipios/FeatureServer',
        'https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted/Concelhos_RAA/FeatureServer',
        'https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted/Concelhos_Arquip%C3%A9lago_da_Madeira/FeatureServer',
        'https://creativecommons.org/licenses/by/4.0/',
        'https://download.geonames.org/export/dump/PT.zip',
        'https://creativecommons.org/licenses/by/4.0/',
        'https://www.wikidata.org/',
        'https://creativecommons.org/publicdomain/zero/1.0/',
        'https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt',
        'https://ui.adsabs.harvard.edu/abs/2007A&A...474..653V',
        'https://vizier.cfa.harvard.edu/viz-bin/VizieR',
      ]);
    });

    it('credits the data sources as worded in the plan, with links', async () => {
      await open();

      expect(text(get('.credits'))).toBe(
        'Fontes dos dados: municípios, Direção-Geral do Território (DGT), CAOP (continente, Açores, Madeira), CC BY 4.0, adaptado. Coordenadas das sedes de concelho: GeoNames, CC BY 4.0, adaptado, e Wikidata, CC0. Nomes das estrelas: IAU Working Group on Star Names, CC BY. Dados das estrelas: Hipparcos (ESA 1997; van Leeuwen 2007) e Bright Star Catalogue, via VizieR, CDS, Estrasburgo.',
      );
      expect([...page.querySelectorAll('.credits a')].map((a) => text(a))).toEqual([
        'continente',
        'Açores',
        'Madeira',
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
