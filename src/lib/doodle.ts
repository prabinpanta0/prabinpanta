// Shared seeded drawing helpers: deterministic random for the
// generated art (social previews, poem favicons), and the spline
// path builder behind the wobbly section dividers.

export interface Point {
  x: number;
  y: number;
}

const round = (value: number) => Math.round(value * 10) / 10;

// Catmull-Rom spline through points, emitted as cubic beziers. This is
// what makes generated lines curve like a pen instead of snapping
// between polyline corners.
export function smoothPath(points: Point[]): string {
  if (points.length < 2) return '';
  const p = (index: number): Point =>
    points[Math.min(points.length - 1, Math.max(0, index))];
  let d = `M${round(p(0).x)} ${round(p(0).y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${round(c1x)} ${round(c1y)} ${round(c2x)} ${round(c2y)} ${round(p2.x)} ${round(p2.y)}`;
  }
  return d;
}

export function seededRandom(seed: string | number) {
  let state = 2166136261;
  const text = String(seed);
  for (const char of text) {
    state ^= char.codePointAt(0) ?? 0;
    state = Math.imul(state, 16777619);
  }
  state = state >>> 0;
  if (state === 0) state = 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
