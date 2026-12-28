// The Three.js objects of an astrolabe. One group for each layer of the stack, and inside them one
// object for each drawing, so that a new municipality rebuilds only its plate.

import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  SRGBColorSpace,
  Shape as ThreeShape,
  Vector2,
} from 'three';

import { reteRadius, vaneWall, type Shape, type Wall } from '../astrolabe/flat-geometry';
import { STROKES, type GroupPrimitive } from '../astrolabe/primitives';
import { DISC_DROP, type Instrument } from '../preview/instrument';
import {
  BODY_THICKNESS,
  COLOURS,
  LAYER_GAP,
  LIFT,
  MATERIALS,
  PIN_HEAD,
  RETE_DEPTH,
  TEXT_PIXELS_PER_MM,
  TOOL_THICKNESS,
  VANE_THICKNESS,
} from './constants';
import { cutShape, engraving, pinRadius, ribbon, screenWidth, texts } from './scene-data';
import { paintTexts, textBox, type TextContext } from './text-paint';

export type CreateCanvas = (
  width: number,
  height: number,
) => TexImageSource & { getContext(id: '2d'): TextContext | null };

/** Heights above the middle of the body, towards the front; the alidade mirrors them behind it. */
export const HEIGHTS = {
  face: BODY_THICKNESS / 2,
  film: BODY_THICKNESS / 2 + LAYER_GAP,
  rete: BODY_THICKNESS / 2 + LAYER_GAP + RETE_DEPTH,
  rule: BODY_THICKNESS / 2 + 2 * LAYER_GAP + RETE_DEPTH,
  alidade: BODY_THICKNESS / 2 + LAYER_GAP,
};

export type LayerName = 'pin' | 'rule' | 'rete' | 'body' | 'alidade';

/** How many steps each layer moves apart, forwards or backwards, when the stack is opened. */
export const SEPARATION: Record<LayerName, number> = {
  pin: 3,
  rule: 2,
  rete: 1,
  body: 0,
  alidade: -1,
};

interface Built {
  source: GroupPrimitive;
  object: Group;
  /** What belongs to this object alone, and goes with it. */
  owned: { dispose(): void }[];
}

const geometryOf = (positions: number[]): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const threeShape = ({ outline, holes }: Shape): ThreeShape => {
  const points = (loop: Shape['outline']) => loop.map(({ x, y }) => new Vector2(x, y));
  const shape = new ThreeShape(points(outline));
  shape.holes.push(...holes.map((hole) => new Path(points(hole))));
  return shape;
};

/** A solid of the given thickness, from z = 0 forwards. Group 0 is its faces, 1 its sides. */
const solid = (shape: Shape, depth: number): ExtrudeGeometry =>
  new ExtrudeGeometry(threeShape(shape), { depth, bevelEnabled: false });

const STAND = new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);

export class AstrolabeScene {
  readonly root = new Group();
  readonly layers: Record<LayerName, Group>;

  private readonly built = new Map<string, Built>();
  private readonly materials = {
    glass: new MeshStandardMaterial({
      ...MATERIALS.glass,
      transparent: true,
    }),
    metal: new MeshStandardMaterial(MATERIALS.metal),
    blade: new MeshStandardMaterial({ ...MATERIALS.blade, transparent: true, depthWrite: false }),
    engraved: new MeshBasicMaterial({ color: COLOURS.engraved, toneMapped: false }),
    rete: new MeshStandardMaterial({ ...MATERIALS.rete, color: COLOURS.rete }),
    film: new MeshBasicMaterial({ ...MATERIALS.film, transparent: true, depthWrite: false }),
  };

  constructor(private readonly createCanvas: CreateCanvas) {
    const layer = (name: LayerName): Group => {
      const group = new Group();
      group.name = name;
      group.userData['separation'] = SEPARATION[name];
      // The pin of the instrument is below the middle of the frame, which is what it turns about.
      group.position.y = -DISC_DROP;
      this.root.add(group);
      return group;
    };
    this.layers = {
      pin: layer('pin'),
      rule: layer('rule'),
      rete: layer('rete'),
      body: layer('body'),
      alidade: layer('alidade'),
    };
  }

  /** Builds what is new in `instrument`. What has not changed stays as it is. */
  show(instrument: Instrument): void {
    const { front, back, rete, rule, alidade, pinholeVane, targetVane } = instrument;
    const { body } = this.layers;

    this.replace('mother', back, body, (object, owned) => {
      // The outline of the back and of the front are the same, and symmetrical.
      const geometry = this.own(owned, solid(cutShape(back), BODY_THICKNESS));
      const mesh = new Mesh(geometry, [this.materials.glass, this.materials.metal]);
      mesh.name = 'body-solid';
      mesh.position.z = -BODY_THICKNESS / 2;
      object.add(mesh);
    });
    this.replace('front', front, body, (object, owned) => {
      this.face(object, owned, front, HEIGHTS.face);
    });
    this.replace('back', back, body, (object, owned) => {
      // Turned about the vertical axis: its own left is the right of the front.
      object.rotation.y = Math.PI;
      this.face(object, owned, back, HEIGHTS.face);
    });
    this.replace('rete', rete, this.layers.rete, (object, owned) => {
      const film = new Mesh(
        this.own(owned, new CircleGeometry(reteRadius(rete), 128)),
        this.materials.film,
      );
      film.name = 'film';
      film.position.z = HEIGHTS.film;
      object.add(film);
      this.face(object, owned, rete, HEIGHTS.rete, this.materials.rete, RETE_DEPTH);
    });
    this.replace('rule', rule, this.layers.rule, (object, owned) => {
      this.blade(object, owned, rule, HEIGHTS.rule);
    });
    this.replace('alidade', alidade, this.layers.alidade, (object, owned) => {
      object.rotation.y = Math.PI;
      this.blade(object, owned, alidade, HEIGHTS.alidade);
      const walls = [vaneWall(pinholeVane, alidade, 1), vaneWall(targetVane, alidade, -1)] as const;
      for (const wall of walls) {
        this.wall(object, owned, wall, alidade.rotation, HEIGHTS.alidade + TOOL_THICKNESS);
      }
    });
    this.replace('pin', rule, this.layers.pin, (object, owned) => {
      this.pin(object, owned, pinRadius(rule));
    });
  }

  dispose(): void {
    for (const key of [...this.built.keys()]) this.remove(key);
    Object.values(this.materials).forEach((material: Material) => material.dispose());
  }

  private replace(
    key: string,
    source: GroupPrimitive,
    layer: Group,
    build: (object: Group, owned: Built['owned']) => void,
  ): void {
    if (this.built.get(key)?.source === source) return;
    this.remove(key);
    const object = new Group();
    object.name = key;
    const owned: Built['owned'] = [];
    build(object, owned);
    layer.add(object);
    this.built.set(key, { source, object, owned });
  }

  private remove(key: string): void {
    const old = this.built.get(key);
    if (!old) return;
    old.object.removeFromParent();
    old.owned.forEach((resource) => resource.dispose());
    this.built.delete(key);
  }

  private own<T extends { dispose(): void }>(owned: Built['owned'], resource: T): T {
    owned.push(resource);
    return resource;
  }

  /** The strokes of a drawing as one mesh, and its texts as one texture, on a surface. */
  private face(
    object: Group,
    owned: Built['owned'],
    drawing: GroupPrimitive,
    height: number,
    material: Material = this.materials.engraved,
    depth = 0,
  ): void {
    const lines = new Mesh(this.own(owned, geometryOf(engraving(drawing, 0, depth))), material);
    lines.name = 'lines';
    lines.position.z = height + LIFT;
    object.add(lines);

    const items = texts(drawing);
    if (!items.length) return;
    const box = textBox(items);
    const canvas = this.createCanvas(
      Math.ceil(box.width * TEXT_PIXELS_PER_MM),
      Math.ceil(box.height * TEXT_PIXELS_PER_MM),
    );
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D canvas for the texts');
    paintTexts(context, items, box);

    const texture = this.own(owned, new CanvasTexture(canvas));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const words = new Mesh(
      this.own(owned, new PlaneGeometry(box.width, box.height)),
      this.own(
        owned,
        new MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    words.name = 'texts';
    words.position.set(box.minX + box.width / 2, box.minY + box.height / 2, height + 2 * LIFT);
    object.add(words);
  }

  /** The rule or the alidade: a thin solid with its engraving. */
  private blade(object: Group, owned: Built['owned'], tool: GroupPrimitive, height: number): void {
    const geometry = this.own(owned, solid(cutShape(tool), TOOL_THICKNESS));
    const mesh = new Mesh(geometry, [this.materials.blade, this.materials.metal]);
    mesh.name = 'blade';
    mesh.position.z = height;
    object.add(mesh);
    this.face(object, owned, tool, height + TOOL_THICKNESS);
  }

  /** A vane wall, standing across the alidade, with its marks on both of its faces. */
  private wall(
    object: Group,
    owned: Built['owned'],
    { x, y, shape, marks }: Wall,
    turn: number,
    height: number,
  ): void {
    // From the axes of the wall (across, up, through) to those of the face it stands on.
    const stand = (geometry: BufferGeometry): Mesh['geometry'] =>
      geometry.applyMatrix4(STAND).translate(x, y, height).rotateZ(turn);

    const body = this.own(
      owned,
      stand(solid(shape, VANE_THICKNESS).translate(0, 0, -VANE_THICKNESS / 2)),
    );
    const mesh = new Mesh(body, this.materials.metal);
    mesh.name = 'vane';
    object.add(mesh);

    const strokes: number[] = [];
    const z = VANE_THICKNESS / 2 + LIFT;
    for (const side of [1, -1]) {
      for (const { line, style } of marks) {
        // The back face is the front one turned half round: x and z change sign.
        const points = line.points.map(({ x, y }) => ({ x: side * x, y }));
        const out: number[] = [];
        ribbon(out, { ...line, points }, screenWidth(STROKES[style].width), z);
        strokes.push(...out.map((value, i) => (i % 3 === 1 ? value : side * value)));
      }
    }
    if (!strokes.length) return;
    const lines = new Mesh(this.own(owned, stand(geometryOf(strokes))), this.materials.engraved);
    lines.name = 'vane-marks';
    object.add(lines);
  }

  /** A split pin, turned in one piece: a shank through every layer, with a head at each end. */
  private pin(object: Group, owned: Built['owned'], radius: number): void {
    const front = HEIGHTS.rule + TOOL_THICKNESS;
    const back = -(HEIGHTS.alidade + TOOL_THICKNESS);
    const split = PIN_HEAD.radius * 0.7;
    const tail = back - PIN_HEAD.height / 2;
    // The profile, from the back to the front, as (radius, height).
    const profile = [
      [0, tail],
      [split, tail],
      [split, back],
      [radius, back],
      [radius, front],
      [PIN_HEAD.radius, front],
      [PIN_HEAD.radius * 0.8, front + PIN_HEAD.height],
      [0, front + PIN_HEAD.height],
    ].map(([r, z]) => new Vector2(r, z));
    const geometry = this.own(owned, new LatheGeometry(profile, 32).rotateX(Math.PI / 2));
    const mesh = new Mesh(geometry, this.materials.metal);
    mesh.name = 'pin-metal';
    object.add(mesh);
  }
}
