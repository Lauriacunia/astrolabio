import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { LanguageLinks } from './language-links';

async function render(localeId: string, url = '/') {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: LOCALE_ID, useValue: localeId }],
  });
  const fixture = TestBed.createComponent(LanguageLinks);
  const router = TestBed.inject(Router);
  await router.navigateByUrl(url);
  await fixture.whenStable();

  const links = () => [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
  const hrefs = () => links().map((link) => link.getAttribute('href'));
  return { fixture, router, links, hrefs };
}

describe('LanguageLinks', () => {
  it('links to the three languages, each named and tagged in its own language', async () => {
    const { links, hrefs } = await render('en');

    expect(hrefs()).toEqual(['/pt/', '/es/', '/en/']);
    expect(links().map((link) => link.textContent?.trim())).toEqual([
      'Português',
      'Español',
      'English',
    ]);
    expect(links().map((link) => link.getAttribute('lang'))).toEqual(['pt-PT', 'es', 'en']);
  });

  it.each([
    ['pt-PT', 'Português'],
    ['es', 'Español'],
    ['en', 'English'],
    ['en-US', 'English'],
  ])('marks only the current language when the locale is %s', async (localeId, name) => {
    const { links } = await render(localeId);

    const current = links().filter((link) => link.getAttribute('aria-current') === 'page');

    expect(current.map((link) => link.textContent?.trim())).toEqual([name]);
  });

  it('keeps the query string and fragment of the current URL', async () => {
    const { hrefs } = await render('en', '/?place=porto#parts');

    expect(hrefs()).toEqual([
      '/pt/?place=porto#parts',
      '/es/?place=porto#parts',
      '/en/?place=porto#parts',
    ]);
  });

  it('updates the links when the URL changes', async () => {
    const { fixture, router, hrefs } = await render('en', '/?place=porto');

    await router.navigateByUrl('/?place=faro');
    await fixture.whenStable();

    expect(hrefs()[0]).toBe('/pt/?place=faro');
  });
});
