// Draws the scene on a canvas, only when something has changed or is moving, and never while it
// cannot be seen.

import { DirectionalLight, PerspectiveCamera, Scene, type Texture } from 'three';

import { DISC, type Instrument } from '../preview/instrument';
import type { Framing } from '../callout-layout';
import { AstrolabeScene, LAYERS, type CreateCanvas } from './astrolabe-scene';
import { CAMERA, LIGHT, MAX_PIXEL_RATIO, NIGHT_THEME, PAPER_THEME } from './constants';
import { frame, onCanvas, turned, type Point3, type Pose, type Shot } from './framing';
import { ENTRANCE, Motion, OPENING } from './motion';

/** What draws: WebGLRenderer in a browser. */
export interface SceneRenderer {
  render(scene: Scene, camera: PerspectiveCamera): void;
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number, updateStyle: boolean): void;
  /** Light from all round, made in code. */
  environment?: Texture;
  dispose(): void;
}

export interface ViewerOptions {
  canvas: HTMLCanvasElement;
  createRenderer: (canvas: HTMLCanvasElement) => SceneRenderer;
  createCanvas: CreateCanvas;
  reducedMotion: boolean;
  /** The layers apart along the pin, for a dark background, with callouts to them. */
  exploded?: ExplodedOptions;
  requestFrame: (callback: (milliseconds: number) => void) => number;
  cancelFrame: (handle: number) => void;
  onFirstFrame: () => void;
  /** Drawing is no longer possible: the flat drawing must take over. */
  onFailure: () => void;
}

export interface ExplodedOptions {
  /** Called at each frame with the point that the callout of each layer ends at, front to back. */
  onAnchors: (anchors: { x: number; y: number }[]) => void;
}

/** A frame after a pause moves no further than this. */
const LONGEST_STEP = 0.05;
/** The first frame of a movement, which has no frame before it to be timed from. */
const FIRST_STEP = 1 / 60;

export class AstrolabeViewer {
  readonly scene = new Scene();
  readonly content: AstrolabeScene;
  private readonly camera: PerspectiveCamera;
  private readonly renderer: SceneRenderer;
  private readonly motion: Motion;
  private readonly listeners = new AbortController();

  private frame?: number;
  private lastTime?: number;
  private onScreen = false;
  private pageVisible = true;
  private sized = false;
  private filled = false;
  private dirty = false;
  private drawn = false;
  private disposed = false;
  private dragFrom?: { id: number; x: number; y: number };
  private framing?: Framing;
  private size = { width: 0, height: 0 };
  private ratio = 0;

  constructor(private readonly options: ViewerOptions) {
    this.renderer = options.createRenderer(options.canvas);
    const apart = !!options.exploded;
    this.content = new AstrolabeScene(
      options.createCanvas,
      apart ? NIGHT_THEME : PAPER_THEME,
      apart,
    );
    this.motion = new Motion(options.reducedMotion, apart ? OPENING : ENTRANCE);
    // The same order of turns as `turned` in framing.ts.
    if (apart) this.content.root.rotation.order = 'YXZ';

    const distance = DISC.height / 2 / Math.tan(CAMERA.fieldOfView / 2);
    this.camera = new PerspectiveCamera(
      (CAMERA.fieldOfView * 180) / Math.PI,
      DISC.width / DISC.height,
      distance / 4,
      distance * 3,
    );
    this.camera.position.z = distance;

    const light = new DirectionalLight('#ffffff', LIGHT.intensity);
    light.position.set(...LIGHT.position);
    this.scene.environment = this.renderer.environment ?? null;
    this.scene.add(this.content.root, light);
    this.listen();
  }

  show(instrument: Instrument): void {
    if (this.disposed) return;
    this.content.show(instrument);
    this.filled = true;
    this.invalidate();
  }

  /** `framing` is for the exploded view alone. */
  resize(width: number, height: number, pixelRatio: number, framing?: Framing): void {
    if (this.disposed || !width || !height) return;
    const ratio = Math.min(pixelRatio, MAX_PIXEL_RATIO);
    const same = width === this.size.width && height === this.size.height;
    if (same && ratio === this.ratio) return;
    this.ratio = ratio;
    this.size = { width, height };
    this.framing = framing;
    if (framing) this.motion.rest = framing.rest;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.sized = true;
    if (!this.seen || !this.drawn) {
      this.invalidate();
      return;
    }
    // A new size clears the canvas: drawn again at once, it does not blink.
    if (!this.motion.moving) this.stop();
    this.paint();
  }

  /** Opens the exploded view, once. */
  separate(): void {
    this.motion.start();
    this.wake();
  }

  setOnScreen(onScreen: boolean): void {
    this.onScreen = onScreen;
    this.wake();
  }

  setPageVisible(visible: boolean): void {
    this.pageVisible = visible;
    this.wake();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.listeners.abort();
    this.content.dispose();
    this.renderer.environment?.dispose();
    this.renderer.dispose();
  }

  private get seen(): boolean {
    return this.onScreen && this.pageVisible;
  }

  private invalidate(): void {
    this.dirty = true;
    this.wake();
  }

  /** Asks for a frame if there is something to draw and someone to see it. */
  private wake(): void {
    if (this.disposed) return;
    if (!this.seen) {
      this.stop();
      return;
    }
    const ready = this.sized && this.filled;
    if (this.frame === undefined && ready && (this.dirty || this.motion.moving)) {
      this.frame = this.options.requestFrame((time) => this.draw(time));
    }
  }

  private stop(): void {
    if (this.frame !== undefined) this.options.cancelFrame(this.frame);
    this.frame = undefined;
    this.lastTime = undefined;
  }

  private draw(time: number): void {
    this.frame = undefined;
    if (this.disposed || !this.seen) return;
    if (this.motion.moving) {
      const step =
        this.lastTime === undefined
          ? FIRST_STEP
          : Math.min(LONGEST_STEP, (time - this.lastTime) / 1000);
      this.motion.advance(step);
    }
    if (!this.paint()) return;
    // Time is only counted from one frame to the next of the same movement.
    this.lastTime = this.motion.moving ? time : undefined;
    if (!this.drawn) {
      this.drawn = true;
      this.options.onFirstFrame();
    }
    this.wake();
  }

  /** Draws the scene as it now is. False if it cannot. */
  private paint(): boolean {
    const pose = this.motion.pose;
    this.content.root.rotation.set(pose.pitch, pose.yaw, 0);
    this.content.separate(this.motion.progress);
    let anchors: { x: number; y: number }[] | undefined;
    try {
      anchors = this.framing && this.aim(pose, this.framing);
      this.renderer.render(this.scene, this.camera);
    } catch (error) {
      console.error(error);
      this.options.onFailure();
      return false;
    }
    this.dirty = false;
    if (anchors) this.options.exploded?.onAnchors(anchors);
    return true;
  }

  /**
   * Places the camera so that the stack fills the canvas, and returns where each callout ends. The
   * camera is set by the stack fully apart, so that it stands still while the layers move.
   */
  private aim(pose: Pose, { rest, insets, sides }: Framing): { x: number; y: number }[] {
    const progress = this.motion.progress;
    const fieldOfView = CAMERA.fieldOfView;
    this.content.separate(1);
    const apart = this.points();
    this.content.separate(progress);
    const framed = (at: Pose, nearest = 0): Shot =>
      frame(
        apart.flat().map((point) => turned(point, at)),
        this.size,
        insets,
        fieldOfView,
        nearest,
      );
    // A turn away from rest can push the camera back, never pull it closer.
    const shot = framed(pose, framed(rest).distance);

    const { width, height } = this.size;
    this.camera.position.set(shot.x, shot.y, shot.distance);
    this.camera.near = shot.distance / 4;
    this.camera.far = shot.distance * 3;
    this.camera.setViewOffset(
      width,
      height,
      width / 2 - shot.centre.x,
      height / 2 - shot.centre.y,
      width,
      height,
    );

    return this.points().map((layer, i) => {
      const seen = layer.map((point) => onCanvas(turned(point, pose), shot));
      const reach = ({ x }: { x: number }): number => (sides[i] === 'right' ? x : -x);
      return seen.reduce((best, point) => (reach(point) > reach(best) ? point : best));
    });
  }

  /** The rim of each layer where it now is, before the turn, front to back. */
  private points(): Point3[][] {
    const { layers, outlines } = this.content;
    return LAYERS.map((name) => {
      const { position, rotation, scale } = layers[name];
      return outlines[name].map((point) =>
        point.clone().multiply(scale).applyEuler(rotation).add(position),
      );
    });
  }

  // No wheel handler: the wheel scrolls the page. The canvas takes no focus.
  private listen(): void {
    const { canvas } = this.options;
    const { signal } = this.listeners;
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
    ): void => canvas.addEventListener(type, handler, { signal });

    on('pointerdown', (event) => {
      if (event.button !== 0) return;
      this.dragFrom = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture?.(event.pointerId);
    });
    on('pointermove', (event) => {
      const from = this.dragFrom;
      if (from && from.id === event.pointerId) {
        // A vertical movement of a finger scrolls the page instead.
        const dy = event.pointerType === 'touch' ? 0 : event.clientY - from.y;
        this.motion.drag(event.clientX - from.x, dy);
        this.dragFrom = { id: from.id, x: event.clientX, y: event.clientY };
        this.invalidate();
      } else if (event.pointerType !== 'touch') {
        const box = canvas.getBoundingClientRect();
        if (!box.width || !box.height) return;
        this.motion.point(
          (2 * (event.clientX - box.left)) / box.width - 1,
          (2 * (event.clientY - box.top)) / box.height - 1,
        );
        this.wake();
      }
    });
    const release = (): void => {
      this.dragFrom = undefined;
    };
    on('pointerup', release);
    on('pointercancel', release);
    on('pointerleave', () => {
      this.motion.point(0, 0);
      this.wake();
    });
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        this.options.onFailure();
      },
      { signal },
    );
  }
}
