// Hand-drawn line generation shared by the Astro scribble components
// (server render) and their client scripts (fresh seed on every load).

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

export interface Doodle {
  path: string;
  ticks: string;
  dots: Array<{ cx: number; cy: number }>;
}

const clampX = (value: number) => Math.min(60, Math.max(4, value));
const clampY = (value: number) => Math.min(36, Math.max(4, value));

// One unique doodle per seed: loop walk, spiral, zigzag peaks (rounded
// by the spline), or a constellation of dots joined in reading order.
export function generateDoodle(seed: string | number, branches = 0): Doodle {
  const random = seededRandom(seed);
  const mode = Math.floor(random() * 4);
  const phase = random() * Math.PI * 2;
  const points: Point[] = [];
  const dots: Doodle['dots'] = [];

  if (mode === 0) {
    let angle = phase;
    for (let i = 0; i < 26; i++) {
      angle += 0.65 + random() * 0.55;
      const radius = 13 + Math.sin(i * 2.1 + phase) * 5 + (random() - 0.5) * 4;
      points.push({
        x: clampX(32 + Math.cos(angle) * radius * 1.35),
        y: clampY(20 + Math.sin(angle) * radius * 0.85),
      });
    }
  } else if (mode === 1) {
    let angle = phase;
    for (let i = 0; i < 30; i++) {
      angle += 0.42 + random() * 0.16;
      const radius = 19 - (i / 30) * 12 + (random() - 0.5) * 3;
      points.push({
        x: clampX(32 + Math.cos(angle) * radius * 1.25),
        y: clampY(20 + Math.sin(angle) * radius * 0.8),
      });
    }
  } else if (mode === 2) {
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const x = 6 + (i / steps) * 42;
      const peak = i % 2 === 0;
      points.push({ x, y: peak ? 8 + random() * 7 : 24 + random() * 7 });
    }
    const end = points[points.length - 1];
    for (let i = 1; i <= 4; i++) {
      const angle = (i / 4) * Math.PI * 1.6 + phase;
      points.push({
        x: clampX(end.x + 5 + Math.cos(angle) * 4.5),
        y: clampY(end.y + Math.sin(angle) * 5),
      });
    }
  } else {
    const raw = Array.from({ length: 8 }, () => ({
      x: 6 + random() * 52,
      y: 7 + random() * 26,
    })).sort((a, b) => a.x - b.x);
    points.push(...raw);
    dots.push(...raw.map((point) => ({ cx: round(point.x), cy: round(point.y) })));
  }

  const path =
    mode === 3
      ? points.map((point, index) => `${index === 0 ? 'M' : 'L'}${round(point.x)} ${round(point.y)}`).join(' ')
      : smoothPath(points);

  const branchCount = Math.min(Math.max(branches, 0), 5);
  const tickPaths: string[] = [];
  for (let i = 0; i < branchCount; i++) {
    const from = points[Math.floor((i + 1) * (points.length / (branchCount + 1)))];
    const dx = round(clampX(from.x + (random() - 0.5) * 7));
    const dy = round(clampY(from.y - 5 - random() * 3));
    tickPaths.push(smoothPath([from, { x: dx, y: dy }]));
    dots.push({ cx: dx, cy: dy });
  }

  return { path, ticks: tickPaths.join(' '), dots };
}
