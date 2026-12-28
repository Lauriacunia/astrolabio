import { Box3, BufferGeometry, Material, Mesh, type Object3D, Texture, Vector3 } from 'three';

import type { Instrument } from '../preview/instrument';
import { AstrolabeScene } from './astrolabe-scene';
import { fakeCanvas, instruments } from './testing';

describe('AstrolabeScene', () => {
  let porto: Instrument;
  let funchal: Instrument;
  let scene: AstrolabeScene;

  beforeAll(async () => {
    [porto, funchal] = await instruments('porto', 'funchal');
  });

  beforeEach(() => {
    scene = new AstrolabeScene(fakeCanvas);
    scene.show(porto);
    scene.root.updateMatrixWorld(true);
  });

  afterEach(() => vi.restoreAllMocks());

  const named = (name: string): Object3D => scene.root.getObjectByName(name)!;
  const bounds = (object: Object3D) => new Box3().setFromObject(object, true);
  const meshes = (): Mesh[] => {
    const found: Mesh[] = [];
    scene.root.traverse((o) => {
      if (o instanceof Mesh) found.push(o);
    });
    return found;
  };

  it('stacks the rule, the rete, the body and the alidade from front to back', () => {
    const [rule, rete, body, alidade] = ['rule', 'rete', 'mother', 'alidade'].map((name) =>
      bounds(named(name)),
    );

    expect(rule.min.z).toBeGreaterThan(rete.max.z);
    expect(rete.min.z).toBeGreaterThan(body.max.z);
    expect(alidade.max.z).toBeLessThan(body.min.z);
  });

  it('gives each layer its own group, ordered by how far it moves apart', () => {
    const separations = ['pin', 'rule', 'rete', 'body', 'alidade'].map(
      (name) => scene.layers[name as keyof typeof scene.layers].userData['separation'],
    );

    expect(separations).toEqual([3, 2, 1, 0, -1.25]);
    expect(scene.root.children).toHaveLength(5);
  });

  it('turns the vanes outwards, away from the back of the body', () => {
    const body = bounds(named('mother'));
    const vanes: Object3D[] = [];
    scene.layers.alidade.traverse((o) => {
      if (o.name === 'vane') vanes.push(o);
    });

    expect(vanes).toHaveLength(2);
    for (const vane of vanes) {
      const box = bounds(vane);
      expect(box.max.z).toBeLessThan(body.min.z);
      // 14 mm of wall, out from the alidade.
      expect(box.max.z - box.min.z).toBeCloseTo(14, 4);
    }
  });

  it('mirrors the back, seen from its own side', () => {
    const own = new Box3().setFromBufferAttribute(
      (named('back').getObjectByName('lines') as Mesh).geometry.getAttribute('position') as never,
    );
    const world = bounds(named('back').getObjectByName('lines')!);

    expect(world.min.x).toBeCloseTo(-own.max.x, 3);
    expect(world.max.x).toBeCloseTo(-own.min.x, 3);
  });

  it('keeps the suspension hole open in the solid body', () => {
    const position = (named('body-solid') as Mesh).geometry.getAttribute('position');
    const points = Array.from({ length: position.count }, (_, i) =>
      new Vector3().fromBufferAttribute(position, i),
    );

    expect(points.some((p) => Math.abs(Math.hypot(p.x, p.y - 115) - 2.5) < 1e-3)).toBe(true);
    expect(points.every((p) => Math.hypot(p.x, p.y - 115) > 2.49)).toBe(true);
  });

  it('rebuilds only the plate for another municipality, and frees the old one', () => {
    const before = new Map(meshes().map((mesh) => [mesh, mesh.geometry]));
    const plate = named('front').children as Mesh[];
    const freed = vi.fn();
    plate.forEach((mesh) => mesh.geometry.addEventListener('dispose', freed));
    const words = plate[1].material as Material & { map: Texture };
    words.addEventListener('dispose', freed);
    words.map.addEventListener('dispose', freed);

    scene.show(funchal);

    expect(freed).toHaveBeenCalledTimes(4);
    const kept = meshes().filter((mesh) => before.has(mesh));
    expect(kept).toHaveLength(before.size - plate.length);
    expect(meshes()).toHaveLength(before.size);
  });

  it('frees every geometry, material and texture when it goes', () => {
    const disposed = new Set<unknown>();
    const resources = new Set<BufferGeometry | Material | Texture>();
    for (const mesh of meshes()) {
      resources.add(mesh.geometry);
      for (const material of [mesh.material].flat()) {
        resources.add(material);
        const { map } = material as { map?: Texture | null };
        if (map) resources.add(map);
      }
    }
    resources.forEach((r) => (r as Texture).addEventListener('dispose', () => disposed.add(r)));

    scene.dispose();

    expect(disposed.size).toBe(resources.size);
    expect(meshes()).toEqual([]);
  });

  it('draws with few calls and few triangles', () => {
    let calls = 0;
    let triangles = 0;
    for (const { geometry, material } of meshes()) {
      // A call for each group only where each group has its own material.
      calls += Array.isArray(material) ? geometry.groups.length : 1;
      triangles += (geometry.index ?? geometry.getAttribute('position')).count / 3;
    }

    expect(calls).toBeLessThanOrEqual(30);
    expect(triangles).toBeLessThan(150_000);
  });
});
