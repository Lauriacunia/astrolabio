import type { PerspectiveCamera, Scene } from 'three';

import type { Instrument } from '../preview/instrument';
import { MOTION } from './constants';
import { fakeCanvas, instruments } from './testing';
import { AstrolabeViewer, type SceneRenderer } from './viewer';

describe('AstrolabeViewer', () => {
  let porto: Instrument;
  let funchal: Instrument;
  let canvas: HTMLCanvasElement;
  let viewer: AstrolabeViewer;
  let queue: Map<number, (time: number) => void>;
  let time: number;
  let next: number;
  const renderer = {
    render: vi.fn<(scene: Scene, camera: PerspectiveCamera) => void>(),
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    dispose: vi.fn(),
  } satisfies SceneRenderer;
  const onFirstFrame = vi.fn();
  const onFailure = vi.fn();

  beforeAll(async () => {
    [porto, funchal] = await instruments('porto', 'funchal');
  });

  beforeEach(() => {
    queue = new Map();
    time = 0;
    next = 0;
    vi.clearAllMocks();
  });

  afterEach(() => viewer.dispose());

  function create(reducedMotion = false): void {
    canvas = document.createElement('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    viewer = new AstrolabeViewer({
      canvas,
      createRenderer: () => renderer,
      createCanvas: fakeCanvas,
      reducedMotion,
      requestFrame: (callback) => {
        queue.set(++next, callback);
        return next;
      },
      cancelFrame: (handle) => queue.delete(handle),
      onFirstFrame,
      onFailure,
    });
  }

  function open(reducedMotion = false): void {
    create(reducedMotion);
    viewer.show(porto);
    viewer.resize(400, 460, 3);
    viewer.setOnScreen(true);
  }

  /** Runs frames at 60 a second until none is asked for. Returns how many ran. */
  function run(limit = 1000): number {
    let frames = 0;
    while (queue.size && frames < limit) {
      const [[handle, callback]] = queue;
      queue.delete(handle);
      callback((time += 1000 / 60));
      frames++;
    }
    return frames;
  }

  const pointer = (type: string, init: Record<string, unknown>) =>
    canvas.dispatchEvent(
      Object.assign(new Event(type), { pointerId: 1, pointerType: 'mouse', button: 0, ...init }),
    );
  const rotation = () => viewer.content.root.rotation;

  it('plays a short entrance and then stops asking for frames', () => {
    open();

    const frames = run();

    expect(frames).toBeGreaterThan(MOTION.entranceSeconds * 55);
    expect(frames).toBeLessThan(MOTION.entranceSeconds * 65);
    expect(queue.size).toBe(0);
    expect(rotation().y).toBeCloseTo(MOTION.rest.yaw, 6);
    expect(onFirstFrame).toHaveBeenCalledTimes(1);
  });

  it('limits the pixel ratio', () => {
    open();

    expect(renderer.setPixelRatio).toHaveBeenCalledWith(1.75);
  });

  it('redraws at once when its size changes, so that it does not blink', () => {
    open();
    run();
    renderer.render.mockClear();
    renderer.setSize.mockClear();

    viewer.resize(300, 345, 3);

    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(queue.size).toBe(0);

    viewer.resize(300, 345, 2);
    expect(renderer.setSize).toHaveBeenCalledTimes(1);
    expect(renderer.render).toHaveBeenCalledTimes(1);
  });

  it('draws nothing before it has a size and something to show', () => {
    create();
    viewer.setOnScreen(true);
    viewer.resize(400, 460, 1);
    expect(queue.size).toBe(0);

    viewer.show(porto);
    expect(queue.size).toBe(1);
  });

  it('does not draw off screen, and resumes where it was', () => {
    open();
    run(10);
    const yaw = rotation().y;

    viewer.setOnScreen(false);
    viewer.show(funchal);
    viewer.resize(300, 345, 1);
    expect(queue.size).toBe(0);

    viewer.setOnScreen(true);
    time += 60_000;
    run(1);
    // No jump after the pause.
    expect(Math.abs(rotation().y - yaw)).toBeLessThan(0.02);
  });

  it('does not draw while the tab is hidden', () => {
    open();
    viewer.setPageVisible(false);

    expect(queue.size).toBe(0);
    expect(renderer.render).not.toHaveBeenCalled();

    viewer.setPageVisible(true);
    expect(queue.size).toBe(1);
  });

  it('draws once for another municipality when it is at rest', () => {
    open();
    run();
    renderer.render.mockClear();

    viewer.show(funchal);
    run();

    expect(renderer.render).toHaveBeenCalledTimes(1);
  });

  it('tilts towards the pointer and then rests again', () => {
    open();
    run();

    pointer('pointermove', { clientX: 200, clientY: 100 });
    expect(run()).toBeGreaterThan(5);
    expect(rotation().y).toBeCloseTo(MOTION.rest.yaw + MOTION.tilt.yaw, 3);
    expect(queue.size).toBe(0);

    pointer('pointerleave', {});
    run();
    expect(rotation().y).toBeCloseTo(MOTION.rest.yaw, 3);
  });

  it('turns when dragged, and stays there', () => {
    open(true);
    run();

    pointer('pointerdown', { clientX: 10, clientY: 10 });
    pointer('pointermove', { clientX: 110, clientY: 60 });
    pointer('pointerup', {});
    run();

    expect(rotation().y).toBeCloseTo(MOTION.rest.yaw + 100 * MOTION.dragPerPixel, 6);
    expect(rotation().x).toBeCloseTo(MOTION.rest.pitch + 50 * MOTION.dragPerPixel, 6);
  });

  it('leaves the vertical movement of a finger to the page', () => {
    open(true);
    run();

    pointer('pointerdown', { pointerType: 'touch', clientX: 10, clientY: 10 });
    pointer('pointermove', { pointerType: 'touch', clientX: 30, clientY: 200 });
    run();

    expect(rotation().x).toBeCloseTo(MOTION.rest.pitch, 6);
    expect(rotation().y).toBeGreaterThan(MOTION.rest.yaw);
  });

  it('does not take the wheel', () => {
    open();
    const wheel = new Event('wheel', { cancelable: true });

    canvas.dispatchEvent(wheel);

    expect(wheel.defaultPrevented).toBe(false);
    expect(canvas.tabIndex).toBe(-1);
  });

  it('with reduced motion, has no entrance and no tilt of its own', () => {
    open(true);

    expect(run()).toBe(1);
    pointer('pointermove', { clientX: 200, clientY: 0 });

    expect(queue.size).toBe(0);
    expect(rotation().y).toBeCloseTo(MOTION.rest.yaw, 6);
  });

  it('fails when the context is lost', () => {
    open();

    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));

    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('fails, without a first frame, when drawing fails', () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined);
    renderer.render.mockImplementationOnce(() => {
      throw new Error('no GPU');
    });
    open();

    run(1);

    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onFirstFrame).not.toHaveBeenCalled();
  });

  it('frees the renderer and the scene, once, and stops', () => {
    open();

    viewer.dispose();
    viewer.dispose();
    viewer.show(funchal);
    pointer('pointermove', { clientX: 200, clientY: 0 });

    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(queue.size).toBe(0);
    expect(viewer.content.layers.body.children).toEqual([]);
  });
});
