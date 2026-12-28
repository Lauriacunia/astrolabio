// The entry of the 3D chunk: the viewer with a real WebGL renderer. Everything here needs a
// browser; the rest of this folder does not.

import { PMREMGenerator, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import { TEXT_FONT } from './constants';
import { AstrolabeViewer, type SceneRenderer, type ViewerOptions } from './viewer';

export type CreateViewerOptions = Pick<
  ViewerOptions,
  'canvas' | 'reducedMotion' | 'exploded' | 'onFirstFrame' | 'onFailure'
>;

function createRenderer(canvas: HTMLCanvasElement): SceneRenderer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, 0.04);
  room.dispose();
  generator.dispose();
  return {
    environment: environment.texture,
    render: (scene, camera) => renderer.render(scene, camera),
    setPixelRatio: (ratio) => renderer.setPixelRatio(ratio),
    setSize: (width, height, updateStyle) => renderer.setSize(width, height, updateStyle),
    dispose: () => {
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export async function createViewer(options: CreateViewerOptions): Promise<AstrolabeViewer> {
  // A canvas does not wait for a font as the page does. Without it, the next one serves.
  await document.fonts?.load(`16px ${TEXT_FONT}`).catch(() => undefined);
  return new AstrolabeViewer({
    ...options,
    createRenderer,
    createCanvas: (width, height) =>
      Object.assign(document.createElement('canvas'), { width, height }),
    requestFrame: (callback) => requestAnimationFrame(callback),
    cancelFrame: (handle) => cancelAnimationFrame(handle),
  });
}
