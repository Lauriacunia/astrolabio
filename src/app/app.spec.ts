import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('names the project in the header', () => {
    expect(page.querySelector('header')?.textContent).toContain('Astrolabio');
  });

  it('has a single main heading inside the main landmark', () => {
    const headings = page.querySelectorAll('h1');

    expect(headings.length).toBe(1);
    expect(headings[0].closest('main')).not.toBeNull();
  });

  it('sets the document title', () => {
    expect(TestBed.inject(Title).getTitle()).toBe(
      'Astrolabio: a printable astrolabe for your municipality',
    );
  });

  it('links to the author profiles with visible text in the footer', () => {
    const links = [...page.querySelectorAll<HTMLAnchorElement>('footer a')];

    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
      ['GitHub', 'https://github.com/Lauriacunia'],
      ['LinkedIn', 'https://www.linkedin.com/in/lauriacunia'],
    ]);
  });
});
