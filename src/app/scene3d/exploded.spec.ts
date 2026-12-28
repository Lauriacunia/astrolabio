// The exploded view of the scene and of the viewer, with real drawings.

import { Line, Mesh, type Object3D, type PerspectiveCamera, type Scene, Vector3 } from 'three';

import { framingOf, placeCallouts } from '../callout-layout';
import type { Instrument } from '../preview/instrument';
import { AstrolabeScene, LAYERS } from './astrolabe-scene';
import { EXPLODED, NIGHT_THEME } from './constants';
import { turned } from './framing';
import { Motion, OPENING } from './motion';
import { fakeCanvas, instruments } from './testing';
import { AstrolabeViewer, type SceneRenderer } from './viewer';

let porto: Instrument;
beforeAll(async () => {
  [porto] = await instruments('porto');
});

const depths = (scene: AstrolabeScene) => LAYERS.map((name) => scene.layers[name].position.z);

describe('exploded scene', () => {
  let scene: AstrolabeScene;

  beforeEach(() => {
    scene = new AstrolabeScene(fakeCanvas, NIGHT_THEME, true);
    scene.show(porto);
  });

  afterEach(() => scene.dispose());

  it('starts assembled, with the pin at the centre', () => {
    expect(depths(scene).map((z) => z + 0)).toEqual([0, 0, 0, 0, 0]);
    expect(scene.layers.body.position.y).toBe(0);
    expect(scene.root.getObjectByName('axis')!.visible).toBe(false);
  });

  it('opens along the pin, evenly about the middle of the stack', () => {
    scene.separate(0.5);
    expect(depths(scene)).toEqual([80, 40, 0, -40, -90]);

    scene.separate(1);
    expect(depths(scene)).toEqual([160, 80, 0, -80, -180]);
    expect(scene.layers.pin.scale.x).toBeCloseTo(EXPLODED.pinScale, 9);
    expect(scene.root.getObjectByName('axis')!.scale.z).toBe(1);
  });

  it('leaves the assembled view of the hero as it was', () => {
    const hero = new AstrolabeScene(fakeCanvas);
    hero.show(porto);
    hero.separate(1);

    expect(depths(hero)).toEqual([0, 0, 0, 0, 0]);
    expect(hero.root.children).toHaveLength(5);
    expect(hero.layers.body.position.y).toBe(-15);
    hero.dispose();
  });

  it('shares the data of the strokes with another view of the same astrolabe', () => {
    const other = new AstrolabeScene(fakeCanvas);
    other.show(porto);
    const strokes = (of: AstrolabeScene) =>
      (of.root.getObjectByName('front')!.getObjectByName('lines') as Mesh).geometry.getAttribute(
        'position',
      ).array;

    expect(strokes(other)).toBe(strokes(scene));
    other.dispose();
  });

  it('frees the axis with the rest', () => {
    const axis = scene.root.getObjectByName('axis') as Line;
    const freed = vi.fn();
    axis.geometry.addEventListener('dispose', freed);

    scene.dispose();

    expect(freed).toHaveBeenCalledTimes(1);
  });
});

describe('opening movement', () => {
  it('waits to be started, then eases from 0 to 1 once', () => {
    const motion = new Motion(false, OPENING);
    motion.advance(1);
    expect([motion.progress, motion.moving]).toEqual([0, false]);

    motion.start();
    motion.advance(EXPLODED.seconds / 4);
    // Smooth step: 3t² - 2t³ at a quarter and at a half.
    expect(motion.progress).toBeCloseTo(0.15625, 9);
    motion.advance(EXPLODED.seconds / 4);
    expect(motion.progress).toBeCloseTo(0.5, 9);
    motion.advance(10);
    expect([motion.progress, motion.moving]).toEqual([1, false]);
  });

  it('is open from the start with reduced motion', () => {
    const motion = new Motion(true, OPENING);

    expect([motion.progress, motion.moving]).toEqual([1, false]);
  });

  it('is turned all the way round by a drag, but tipped only a little', () => {
    const motion = new Motion(true, OPENING);

    motion.drag(1000, -10_000);

    // 0.008 radians for each pixel: more than a whole turn.
    expect(motion.pose.yaw).toBeCloseTo(8, 9);
    expect(motion.pose.pitch).toBe(-EXPLODED.dragLimit.pitch);
  });
});

describe('exploded viewer', () => {
  let viewer: AstrolabeViewer;
  let queue: ((time: number) => void)[];
  let time: number;
  let canvas: HTMLCanvasElement;
  let camera: PerspectiveCamera;
  let anchors: { x: number; y: number }[];
  const onAnchors = vi.fn((given: typeof anchors) => (anchors = given));
  const renderer = {
    render: vi.fn((_: Scene, given: PerspectiveCamera) => (camera = given)),
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    dispose: vi.fn(),
  } satisfies SceneRenderer;

  const label = { width: 96, height: 40 };
  const labels = Array(5).fill(label);

  function open(width = 1200, height = 700, reducedMotion = false): void {
    queue = [];
    time = 0;
    canvas = document.createElement('canvas');
    viewer = new AstrolabeViewer({
      canvas,
      createRenderer: () => renderer,
      createCanvas: fakeCanvas,
      reducedMotion,
      exploded: { onAnchors },
      requestFrame: (callback) => queue.push(callback),
      cancelFrame: () => (queue = []),
      onFirstFrame: () => undefined,
      onFailure: () => expect.fail('drawing failed'),
    });
    viewer.show(porto);
    viewer.resize(width, height, 1, framingOf({ width, height }, labels));
    viewer.setOnScreen(true);
  }

  function run(limit = 1000): number {
    let frames = 0;
    for (; queue.length && frames < limit; frames++) queue.shift()!((time += 1000 / 60));
    return frames;
  }

  /** Every point of the stack as the camera sees it, in pixels. */
  function seen(width: number, height: number) {
    const { root, layers, outlines } = viewer.content;
    root.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    return LAYERS.flatMap((name) =>
      outlines[name].map((point) => {
        const placed = point.clone().applyMatrix4(layers[name].matrixWorld);
        const distance = camera.position.z - placed.z;
        const { x, y } = placed.project(camera);
        return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height, distance };
      }),
    );
  }

  const drag = (dx: number, dy: number) => {
    const pointer = (type: string, clientX: number, clientY: number) =>
      canvas.dispatchEvent(
        Object.assign(new Event(type), {
          pointerId: 1,
          pointerType: 'mouse',
          button: 0,
          clientX,
          clientY,
        }),
      );
    pointer('pointerdown', 0, 0);
    pointer('pointermove', dx, dy);
    pointer('pointerup', dx, dy);
  };

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => viewer.dispose());

  it('draws the assembled astrolabe once and waits', () => {
    open();

    expect(run()).toBe(1);
    expect(viewer.content.layers.rule.position.z + 0).toBe(0);
  });

  it('opens when asked, over its duration, and then asks for no more frames', () => {
    open();
    run();
    viewer.separate();

    // Half the time, 51 frames at 60 a second, is half the way: 115 mm for each step.
    run(51);
    expect(viewer.content.layers.rule.position.z).toBeCloseTo(40, 6);
    const rest = run();

    expect(51 + rest).toBeGreaterThanOrEqual(EXPLODED.seconds * 60);
    expect(51 + rest).toBeLessThanOrEqual(EXPLODED.seconds * 60 + 2);
    expect(viewer.content.layers.rule.position.z).toBe(80);
    expect(queue).toHaveLength(0);

    viewer.separate();
    expect(queue).toHaveLength(0);
  });

  // The pose turns as the stack opens, so the distance may change, but only outwards from rest.
  it('is framed by the stack fully apart: never closer than at rest, even assembled', () => {
    const distances: number[] = [];
    renderer.render.mockImplementation((_, given) => {
      distances.push(given.position.z);
      return (camera = given);
    });
    open();
    run();
    viewer.separate();
    run();
    const rest = distances.at(-1)!;

    expect(distances.length).toBeGreaterThan(100);
    expect(Math.min(...distances)).toBeGreaterThanOrEqual(rest - 1e-6);
    renderer.render.mockImplementation((_, given) => (camera = given));
  });

  it('does not open while off screen', () => {
    open();
    run();
    viewer.setOnScreen(false);

    viewer.separate();

    expect(queue).toHaveLength(0);
  });

  it('is open from the start with reduced motion, in one frame', () => {
    open(1200, 700, true);

    expect(run()).toBe(1);
    expect(viewer.content.layers.alidade.position.z).toBe(-180);
  });

  it('ends each callout on a point of its own layer, projected by the camera', () => {
    open(1200, 700, true);
    run();
    const points = seen(1200, 700);

    expect(anchors).toHaveLength(5);
    for (const anchor of anchors) {
      expect(
        Math.min(...points.map((p) => Math.hypot(p.x - anchor.x, p.y - anchor.y))),
      ).toBeLessThan(1e-6);
    }
    // Front to back runs from the top down.
    const ys = anchors.map((a) => a.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
  });

  it('shows the back when turned half round: the alidade comes nearest', () => {
    open(1200, 700, true);
    run();
    const nearness = () => {
      viewer.content.root.updateMatrixWorld(true);
      return LAYERS.map(
        (name) => new Vector3().setFromMatrixPosition(viewer.content.layers[name].matrixWorld).z,
      );
    };
    const before = nearness();
    expect(before).toEqual([...before].sort((a, b) => b - a));

    drag(Math.round(Math.PI / 0.008), 0);
    run();

    const after = nearness();
    expect(after).toEqual([...after].sort((a, b) => a - b));
  });

  // Three.js draws transparent objects from the farthest origin to the nearest.
  it.each([
    ['front', 0],
    ['back', Math.PI],
  ])('draws the texts of the %s over the body, however it is tipped', (face, turn) => {
    open(1200, 700, true);
    const { root } = viewer.content;
    const depth = (object: Object3D) =>
      new Vector3().setFromMatrixPosition(object.matrixWorld).project(camera).z;

    drag(Math.round(turn / 0.008), 0);
    for (const dy of [0, 999, -1999]) {
      drag(0, dy);
      run();
      root.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      const texts = root.getObjectByName(face)!.getObjectByName('texts')!;

      expect(depth(texts)).toBeLessThan(depth(root.getObjectByName('body-solid')!));
    }
  });

  it('keeps the front at the top, on the same height, when turned to the back', () => {
    open(1200, 700, true);
    run();
    const before = anchors.map((a) => a.y);

    drag(Math.round(Math.PI / 0.008), 0);
    run();

    const after = anchors.map((a) => a.y);
    expect(after).toEqual([...after].sort((a, b) => a - b));
    expect(Math.abs(after[0] - before[0])).toBeLessThan(70);
  });

  it('runs down the screen on a narrow canvas, the front at the top', () => {
    open(335, 595, true);
    run();

    const ys = anchors.map((a) => a.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
  });

  it.each([
    [280, 500],
    [335, 595],
    [700, 770],
    [700, 480],
    [280, 246],
    [512, 307],
    [600, 360],
    [666, 345],
    [1230, 653],
    [1300, 765],
  ])('holds every layer and name on a canvas of %i by %i, however dragged', (width, height) => {
    open(width, height, true);

    // A whole turn in steps of about 15 degrees, tipped as far as it goes each way.
    const turn = Array.from({ length: 24 }, () => [33, 0]);
    for (const [dx, dy] of [[0, 0], ...turn, [0, 999], ...turn, [0, -1999], ...turn]) {
      drag(dx, dy);
      run();
      // The extremes alone: one check for each of the points would take many seconds.
      const points = seen(width, height);
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(-0.5);
      expect(Math.max(...xs)).toBeLessThanOrEqual(width + 0.5);
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(-0.5);
      expect(Math.max(...ys)).toBeLessThanOrEqual(height + 0.5);
      expect(Math.min(...points.map((p) => p.distance))).toBeGreaterThan(camera.near);

      const boxes = placeCallouts({ width, height }, anchors, labels);
      boxes.forEach((a, i) => {
        for (const b of boxes.slice(i + 1)) {
          expect(Math.abs(a.x - b.x) >= label.width || Math.abs(a.y - b.y) >= label.height).toBe(
            true,
          );
        }
      });
    }
  });

  it('separates the layers on screen by much of their own size', () => {
    open(1200, 700, true);
    run();
    const height = (z: number) =>
      turned(new Vector3(0, 0, z), framingOf({ width: 1200, height: 700 }, labels).rest).y;

    // One step along the pin is 0.83 of a step up the screen at this pitch.
    expect(height(EXPLODED.gap) - height(0)).toBeGreaterThan(60);
  });
});
