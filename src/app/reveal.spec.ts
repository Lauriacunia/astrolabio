import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Reveal } from './reveal';

@Component({
  imports: [Reveal],
  template: `<p appReveal>One</p>
    <p appReveal>Two</p>`,
})
class Host {}

type Callback = (
  entries: { target: Element; isIntersecting: boolean }[],
  observer: { unobserve: (target: Element) => void },
) => void;

describe('Reveal', () => {
  const observed: Element[] = [];
  const unobserve = vi.fn();
  let callbacks: Callback[];

  beforeEach(() => {
    observed.length = 0;
    callbacks = [];
    unobserve.mockClear();
  });

  afterEach(() => vi.unstubAllGlobals());

  async function open() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll('p')];
  }

  const stubObserver = () =>
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        readonly unobserve = unobserve;
        constructor(callback: Callback) {
          callbacks.push(callback);
        }
        observe(element: Element): void {
          observed.push(element);
        }
      },
    );

  it('watches every element with one observer, and hides none of them by itself', async () => {
    stubObserver();

    const elements = await open();

    expect(callbacks).toHaveLength(1);
    expect(observed).toEqual(elements);
    expect(elements.some((e) => e.hasAttribute('data-waiting'))).toBe(false);
  });

  it('marks what is out of view until it is seen, and then lets it be', async () => {
    stubObserver();
    const [one, two] = await open();
    const report = (target: Element, isIntersecting: boolean) =>
      callbacks[0]([{ target, isIntersecting }], { unobserve });

    report(one, false);
    report(two, true);
    expect([one, two].map((e) => e.hasAttribute('data-waiting'))).toEqual([true, false]);
    expect(unobserve).toHaveBeenCalledExactlyOnceWith(two);

    report(one, true);
    expect(one.hasAttribute('data-waiting')).toBe(false);
    expect(unobserve).toHaveBeenLastCalledWith(one);
  });

  it('stops watching the elements that go away', async () => {
    stubObserver();
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(unobserve).not.toHaveBeenCalled();

    fixture.destroy();

    expect(unobserve.mock.calls.map(([element]) => element)).toEqual(observed);
    expect(observed).toHaveLength(2);
  });

  it('leaves everything in sight without an observer', async () => {
    const elements = await open();

    expect(elements.some((e) => e.hasAttribute('data-waiting'))).toBe(false);
  });
});
