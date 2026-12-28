// The Three.js objects of an astrolabe. One group for each layer of the stack, and inside them one
// object for each drawing, so that a new municipality rebuilds only its plate.

import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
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
  Vector3,
} from 'three';

import { reteRadius, vaneWall, type Shape, type Wall } from '../astrolabe/flat-geometry';
import { STROKES, type GroupPrimitive } from '../astrolabe/primitives';
import { DISC_DROP, type Instrument } from '../preview/instrument';
import {
  BODY_THICKNESS,
  EXPLODED,
  LAYER_GAP,
  LIFT,
  PAPER_THEME,
  PIN_HEAD,
  RETE_DEPTH,
  TEXT_PIXELS_PER_MM,
  PAPER_RETE_DEPTH,
  TOOL_THICKNESS,
  VANE_THICKNESS,
  type Theme,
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
  alidade: -1.25,
};

/** Front to back: the order of the stack along the pin. */
export const LAYERS: readonly LayerName[] = ['pin', 'rule', 'rete', 'body', 'alidade'];

/** The dashes of the axis of the exploded view, and the gaps between them. */
const DASH = { length: 7, gap: 5 };

/** The step about which the exploded stack opens, so that it stays in the middle. */
const MIDDLE = 1;

interface Built {
  source: GroupPrimitive;
  object: Group;
  /** What belongs to this object alone, and goes with it. */
  owned: { dispose(): void }[];
}

const geometryFrom = (position: BufferAttribute): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.computeVertexNormals();
  return geometry;
};

const geometryOf = (positions: number[]): BufferGeometry =>
  geometryFrom(new Float32BufferAttribute(positions, 3));

// The strokes of a drawing take the most work, and every view of the same astrolabe shares them.
const strokes = new WeakMap<GroupPrimitive, Float32Array>();
const strokesOf = (drawing: GroupPrimitive, depth: number): Float32Array => {
  let positions = strokes.get(drawing);
  if (!positions) {
    positions = new Float32Array(engraving(drawing, 0, depth));
    strokes.set(drawing, positions);
  }
  return positions;
};

/** A circle about the pin, at a height. */
const ring = (radius: number, z: number): Vector3[] =>
  Array.from({ length: 72 }, (_, i) => {
    const angle = (i * Math.PI) / 36;
    return new Vector3(radius * Math.cos(angle), radius * Math.sin(angle), z);
  });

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

  /** Points of the rim of each layer, in its group: for the camera and the callouts. */
  readonly outlines: Record<LayerName, Vector3[]> = {
    pin: [],
    rule: [],
    rete: [],
    body: [],
    alidade: [],
  };

  private readonly built = new Map<string, Built>();
  private readonly materials;
  private readonly axis?: LineSegments<BufferGeometry, LineBasicMaterial>;

  constructor(
    private readonly createCanvas: CreateCanvas,
    private readonly theme: Theme = PAPER_THEME,
    private readonly exploded = false,
  ) {
    const { colours, materials } = theme;
    this.materials = {
      glass: new MeshStandardMaterial({ ...materials.glass, transparent: true }),
      metal: new MeshStandardMaterial(materials.metal),
      blade: new MeshStandardMaterial({
        ...materials.blade,
        transparent: true,
        depthWrite: false,
      }),
      engraved: new MeshBasicMaterial({ color: colours.engraved, toneMapped: false }),
      rete: new MeshStandardMaterial({ ...materials.rete, color: colours.rete }),
      film: new MeshBasicMaterial({ ...materials.film, transparent: true, depthWrite: false }),
      paper: new MeshBasicMaterial({ color: colours.paper.face, toneMapped: false }),
      paperSide: new MeshBasicMaterial({ color: colours.paper.side, toneMapped: false }),
    };
    const layer = (name: LayerName): Group => {
      const group = new Group();
      group.name = name;
      group.userData['separation'] = SEPARATION[name];
      // The pin of the instrument is below the middle of the frame, which is what it turns about.
      // The exploded view turns about the pin itself.
      group.position.y = exploded ? 0 : -DISC_DROP;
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
    if (!exploded) return;
    // The common axis of the parts, dashed, from where the last ends up to the first. It is
    // stretched from nothing as they open.
    const [low, high] = [SEPARATION.alidade, SEPARATION.pin].map(
      (step) => (step - MIDDLE) * EXPLODED.gap,
    );
    const dashes: Vector3[] = [];
    for (let z = low; z < high; z += DASH.length + DASH.gap) {
      dashes.push(new Vector3(0, 0, z), new Vector3(0, 0, Math.min(high, z + DASH.length)));
    }
    this.axis = new LineSegments(
      new BufferGeometry().setFromPoints(dashes),
      new LineBasicMaterial({ color: colours.engraved, toneMapped: false }),
    );
    this.axis.name = 'axis';
    this.root.add(this.axis);
    this.separate(0);
  }

  /** Moves the layers apart along the pin: assembled at 0, fully apart at 1. */
  separate(progress: number): void {
    if (!this.exploded) return;
    for (const name of LAYERS) {
      this.layers[name].position.z = (SEPARATION[name] - MIDDLE) * EXPLODED.gap * progress;
    }
    for (const name of LAYERS) this.layers[name].rotation.z = EXPLODED.turns[name] * progress;
    // The body is thin beside the space that now lies around it.
    this.layers.body.scale.z = 1 + (EXPLODED.bodyScale - 1) * progress;
    this.layers.pin.scale.setScalar(1 + (EXPLODED.pinScale - 1) * progress);
    this.axis!.scale.z = progress;
    this.axis!.visible = progress > 0;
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
      this.outlines.body = cutShape(back).outline.map(
        ({ x, y }) => new Vector3(x, y, BODY_THICKNESS / 2),
      );
    });
    this.replace('front', front, body, (object, owned) => {
      this.face(object, owned, front, HEIGHTS.face);
    });
    this.replace('back', back, body, (object, owned) => {
      // Turned about the vertical axis: its own left is the right of the front.
      object.rotation.y = Math.PI;
      this.face(object, owned, back, HEIGHTS.face);
    });
    const openwork = instrument.paperRete;
    this.replace('rete', this.exploded ? openwork : rete, this.layers.rete, (object, owned) => {
      if (this.exploded) {
        this.openworkRete(object, owned, openwork);
        return;
      }
      const film = new Mesh(
        this.own(owned, new CircleGeometry(reteRadius(rete), 128)),
        this.materials.film,
      );
      film.name = 'film';
      film.position.z = HEIGHTS.film;
      object.add(film);
      this.outlines.rete = ring(reteRadius(rete), HEIGHTS.rete);
      this.face(object, owned, rete, HEIGHTS.rete, this.materials.rete, RETE_DEPTH);
    });
    this.replace('rule', rule, this.layers.rule, (object, owned) => {
      this.blade(object, owned, rule, HEIGHTS.rule);
      this.outlines.rule = cutShape(rule).outline.map(
        ({ x, y }) => new Vector3(x, y, HEIGHTS.rule + TOOL_THICKNESS),
      );
    });
    this.replace('alidade', alidade, this.layers.alidade, (object, owned) => {
      object.rotation.y = Math.PI;
      this.blade(object, owned, alidade, HEIGHTS.alidade);
      const walls = [vaneWall(pinholeVane, alidade, 1), vaneWall(targetVane, alidade, -1)] as const;
      for (const wall of walls) {
        this.wall(object, owned, wall, alidade.rotation, HEIGHTS.alidade + TOOL_THICKNESS);
      }
      // Turned about the vertical axis, as the object is: x and z change sign.
      const top = HEIGHTS.alidade + TOOL_THICKNESS;
      const vaneHeight = Math.max(...walls.flatMap((w) => w.shape.outline.map((p) => p.y)));
      this.outlines.alidade = [
        ...cutShape(alidade).outline.map(({ x, y }) => new Vector3(-x, y, -top)),
        ...walls.map(({ x, y }) => {
          const tip = new Vector3(x, y, top + vaneHeight).applyAxisAngle(
            new Vector3(0, 0, 1),
            alidade.rotation,
          );
          return tip.set(-tip.x, tip.y, -tip.z);
        }),
      ];
    });
    this.replace('pin', rule, this.layers.pin, (object, owned) => {
      this.pin(object, owned, pinRadius(rule));
      this.outlines.pin = [
        ...ring(PIN_HEAD.radius, HEIGHTS.rule + TOOL_THICKNESS),
        ...ring(PIN_HEAD.radius, -(HEIGHTS.alidade + TOOL_THICKNESS)),
      ];
    });
  }

  dispose(): void {
    for (const key of [...this.built.keys()]) this.remove(key);
    Object.values(this.materials).forEach((material: Material) => material.dispose());
    this.axis?.geometry.dispose();
    this.axis?.material.dispose();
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
    const positions = new BufferAttribute(strokesOf(drawing, depth), 3);
    const lines = new Mesh(this.own(owned, geometryFrom(positions)), material);
    lines.name = 'lines';
    lines.position.z = height + LIFT;
    object.add(lines);

    const items = texts(drawing, this.theme.colours);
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
    // Moved within the geometry: the object stays on the pin, as the surface under it does.
    // Transparent objects are drawn by the depth of their origins, so an origin to one side would
    // put the texts under the surface when the astrolabe is tipped.
    const plane = new PlaneGeometry(box.width, box.height).translate(
      box.minX + box.width / 2,
      box.minY + box.height / 2,
      0,
    );
    const words = new Mesh(
      this.own(owned, plane),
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
    words.position.z = height + 2 * LIFT;
    object.add(words);
  }

  /** The rete cut out of card: solid, with its windows, so that what is under it shows. */
  private openworkRete(object: Group, owned: Built['owned'], rete: GroupPrimitive): void {
    const shape = cutShape(rete);
    const geometry = this.own(owned, solid(shape, PAPER_RETE_DEPTH));
    const mesh = new Mesh(geometry, [this.materials.paper, this.materials.paperSide]);
    mesh.name = 'openwork';
    mesh.position.z = HEIGHTS.rete - PAPER_RETE_DEPTH;
    object.add(mesh);
    this.face(object, owned, rete, HEIGHTS.rete);
    this.outlines.rete = shape.outline.map(({ x, y }) => new Vector3(x, y, HEIGHTS.rete));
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
