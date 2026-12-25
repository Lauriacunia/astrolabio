import { renderSvg } from './svg';
import type { Primitive } from './primitives';

function parse(elements: Primitive[]): Element {
  const svg = renderSvg(elements, { size: 192, colours: { 'rete-star': '#3D2BE0' } });
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(document.querySelector('parsererror')).toBeNull();
  return document.documentElement;
}

describe('SVG renderer', () => {
  it('has the real physical size in millimetres, centred on the origin', () => {
    const root = parse([]);

    expect(root.getAttribute('width')).toBe('192mm');
    expect(root.getAttribute('height')).toBe('192mm');
    expect(root.getAttribute('viewBox')).toBe('-96 -96 192 192');
  });

  it('turns +y up into SVG coordinates and takes the stroke from the style', () => {
    const line = parse([
      { kind: 'line', from: { x: 1, y: 2 }, to: { x: 3, y: -4 }, style: 'twilight' },
    ]).querySelector('path')!;

    expect(line.getAttribute('d')).toBe('M 1 -2 L 3 4');
    expect(line.getAttribute('stroke-width')).toBe('0.2');
    expect(line.getAttribute('stroke-dasharray')).toBe('1.4 0.9');
  });

  it('draws an anticlockwise arc anticlockwise on screen', () => {
    const arc = parse([
      {
        kind: 'arc',
        centre: { x: 0, y: 0 },
        radius: 10,
        start: 0,
        sweep: Math.PI / 2,
        style: 'edge',
      },
    ]).querySelector('path')!;

    expect(arc.getAttribute('d')).toBe('M 10 0 A 10 10 0 0 0 0 -10');
  });

  it('fills solid shapes in the colour of their style', () => {
    const dot = parse([
      { kind: 'circle', centre: { x: 0, y: 5 }, radius: 1, style: 'rete-star', filled: true },
    ]).querySelector('circle')!;

    expect(dot.getAttribute('cy')).toBe('-5');
    expect(dot.getAttribute('fill')).toBe('#3D2BE0');
  });

  it('escapes text, and follows circles with a text path', () => {
    const root = parse([
      {
        kind: 'arc-text',
        centre: { x: 0, y: 0 },
        radius: 50,
        angle: -Math.PI / 2,
        orientation: 'inward',
        text: '<A & "B">',
        size: 4,
        style: 'label',
      },
    ]);
    const textPath = root.querySelector('textPath')!;

    expect(textPath.textContent).toBe('<A & "B">');
    // Read left to right along the bottom: from the left, anticlockwise on screen.
    expect(root.querySelector('path')!.getAttribute('d')).toBe('M -50 0 A 50 50 0 0 0 50 0');
  });

  it('turns a group clockwise on screen for a negative rotation', () => {
    const group = parse([
      { kind: 'group', name: 'rete', rotation: -Math.PI / 2, children: [] },
    ]).querySelector('g')!;

    expect(group.getAttribute('transform')).toBe('rotate(90)');
  });
});
