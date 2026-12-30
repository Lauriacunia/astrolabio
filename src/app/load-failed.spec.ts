import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { App } from './app';
import { appConfig } from './app.config';
import { orFailure } from './load-failed';

describe('a page that does not load', () => {
  async function show(load: () => Promise<never>) {
    TestBed.configureTestingModule({ providers: [...appConfig.providers] });
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'aprender', loadComponent: () => orFailure(load()) }]);
    const fixture = TestBed.createComponent(App);
    const navigated = router.navigateByUrl('/aprender?place=faro');
    await new Promise((resolve) => setTimeout(resolve));
    return { fixture, navigated };
  }

  const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();

  it('says that it is opening', async () => {
    const { fixture } = await show(() => new Promise<never>(() => undefined));
    await new Promise((resolve) => setTimeout(resolve));

    const page: HTMLElement = fixture.nativeElement;
    TestBed.tick();

    expect(text(page.querySelector('.opening')!)).toBe('A abrir…');
  });

  it('says so, and offers to load it again', async () => {
    const { fixture, navigated } = await show(() => Promise.reject(new Error('offline')));
    await navigated;
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;

    expect(text(page.querySelector('main h1')!)).toBe('Não deu para abrir esta página');
    expect(text(page.querySelector('main p')!)).toBe(
      'Verifica a ligação à Internet e tenta outra vez.',
    );
    // A plain link, so the browser loads the document anew, with the files of today.
    expect(page.querySelector('main a')!.getAttribute('href')).toBe('/aprender?place=faro');
    expect(page.querySelector('.opening')).toBeNull();
  });
});
