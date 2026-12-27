// Draws the scene on a canvas, only when something has changed or is moving, and never while it
// cannot be seen.

import { DirectionalLight, PerspectiveCamera, Scene, type Texture } from 'three';

import { DISC, type Instrument } from '../preview/instrument';
import { AstrolabeScene, type CreateCanvas } from './astrolabe-scene';
import { CAMERA, LIGHT, MAX_PIXEL_RATIO } from './constants';
import { Motion } from './motion';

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
  requestFrame: (callback: (milliseconds: number) => void) => number;
  cancelFrame: (handle: number) => void;
  onFirstFrame: () => void;
  /** Drawing is no longer possible: the flat drawing must take over. */
  onFailure: () => void;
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

  constructor(private readonly options: ViewerOptions) {
    this.renderer = options.createRenderer(options.canvas);
    this.content = new AstrolabeScene(options.createCanvas);
    this.motion = new Motion(options.reducedMotion);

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

  resize(width: number, height: number, pixelRatio: number): void {
    if (this.disposed || !width || !height) return;
    this.renderer.setPixelRatio(Math.min(pixelRatio, MAX_PIXEL_RATIO));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.sized = true;
    this.invalidate();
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
    const { yaw, pitch } = this.motion.pose;
    this.content.root.rotation.set(pitch, yaw, 0);
    try {
      this.renderer.render(this.scene, this.camera);
    } catch (error) {
      console.error(error);
      this.options.onFailure();
      return;
    }
    this.dirty = false;
    // Time is only counted from one frame to the next of the same movement.
    this.lastTime = this.motion.moving ? time : undefined;
    if (!this.drawn) {
      this.drawn = true;
      this.options.onFirstFrame();
    }
    this.wake();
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
