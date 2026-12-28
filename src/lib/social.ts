import sharp from 'sharp';
import { seededRandom } from './doodle';

// Per-poem dynamic artwork, generated at build time:
// - a favicon drawn from the poem's own scribble (unique per poem,
//   branch dots count its published versions)
// - a 1200x630 social preview PNG per poem/collection/version, so a
//   shared link never falls back to the one site-wide image.

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Wrap by words to an approximate character budget for the font size
// in use (serif average advance is roughly half the font size).
function wrapWords(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (current && (current + ' ' + word).length > maxChars) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && current) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 2 ? `${last.slice(0, maxChars - 1).trimEnd()}…` : last;
  }
  return lines;
}

// Wandering threads + scattered shapes seeded per poem: the art
// behind every social preview. Same seed => same picture.
const THREAD_COLORS = ['#D47B60', '#8EA9A2', '#C7A56C'];

function threadArt(seed: string): string {
  const rnd = seededRandom(seed);
  const between = (a: number, b: number) => Math.round(a + rnd() * (b - a));
  let out = '';
  for (const color of THREAD_COLORS) {
    out += `<path fill="none" stroke="${color}" stroke-width="4" d="M760 ${between(40, 590)} C900 ${between(0, 630)} 1040 ${between(0, 630)} 1220 ${between(40, 590)}"/>`;
  }
  for (let i = 0; i < 16; i++) {
    const x = between(820, 1160);
    const y = between(40, 590);
    const r = between(8, 30);
    const shapes = [
      `<circle cx="${x}" cy="${y}" r="${Math.round(r / 2)}"/>`,
      `<rect x="${x}" y="${y}" width="${r}" height="${r}" transform="rotate(${between(0, 90)} ${x} ${y})"/>`,
      `<path d="M${x} ${y - r}L${x + r} ${y + r}H${x - r}Z"/>`,
      `<path d="M${x - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}"/>`,
    ];
    const stroke = rnd() < 0.3 ? THREAD_COLORS[Math.floor(rnd() * 3)] : '#929A94';
    out += `<g fill="none" stroke="${stroke}" stroke-width="2">${shapes[between(0, 3)]}</g>`;
  }
  return out;
}

// Data-URI favicon for poem pages: the site blob mark (same as
// public/favicon.svg) in a seeded route colour, so each poem's tab
// icon differs while staying in the same character family.
export function poemIconDataUri(seed = 'poem', _branches = 0): string {
  const rnd = seededRandom(seed);
  const fill = THREAD_COLORS[Math.floor(rnd() * THREAD_COLORS.length)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${fill}" d="M7 33C4 16 17 5 33 6C50 4 62 18 57 34C64 48 54 62 43 56C38 64 26 62 24 56C13 64 2 49 7 33Z"/><g fill="#151B1B"><ellipse cx="23" cy="29" rx="5" ry="6.5"/><ellipse cx="42" cy="29" rx="5" ry="6.5"/></g><g fill="#FFFFFF"><circle cx="25" cy="26.5" r="2"/><circle cx="44" cy="26.5" r="2"/></g><path fill="none" stroke="#151B1B" stroke-width="4.5" stroke-linecap="round" d="M24 42Q32 50 41 42"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const SERIF = "Georgia, 'Liberation Serif', 'Times New Roman', serif";
const SANS = "'Liberation Sans', Helvetica, Arial, sans-serif";

export interface OgSpec {
  title: string;
  // Fallback lines when no body is given (collections use their
  // description here).
  subtitle?: string;
  // Poem/version body: the preview shows its first four lines.
  body?: string;
  seed: string;
}

export function ogSvg(spec: OgSpec): string {
  const title = spec.title.trim() || 'Untitled poem';
  const rnd = seededRandom(spec.seed);
  const art = threadArt(spec.seed);
  const accent = THREAD_COLORS[Math.floor(rnd() * 3)];
  const lines = spec.body
    ? spec.body
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 4)
    : spec.subtitle
      ? wrapWords(spec.subtitle, 44, 2)
      : [];
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const lineSize = Math.max(20, Math.min(34, Math.floor(680 / (longest * 0.48))));
  const titleSize = Math.max(30, Math.min(64, Math.floor(680 / (title.length * 0.52))));
  const lineBlock = lines
    .map(
      (line, i) =>
        `<text x="80" y="${275 + i * 58}" font-family="${SERIF}" font-size="${lineSize}" fill="#E9E8DF">${escapeXml(line)}</text>`,
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#151B1B"/>
  ${art}
  <rect x="80" y="80" width="120" height="6" fill="${accent}"/>
  <text x="80" y="185" font-family="${SERIF}" font-size="${titleSize}" font-weight="bold" fill="#E9E8DF">${escapeXml(title)}</text>
  ${lineBlock}
  <text x="80" y="560" font-family="${SERIF}" font-style="italic" font-size="24" fill="#929A94">Nefas Dei, prabinpanta.com.np</text>
</svg>`;
}

export async function ogPng(spec: OgSpec): Promise<Uint8Array> {
  const png = await sharp(Buffer.from(ogSvg(spec), 'utf8')).png().toBuffer();
  return new Uint8Array(png);
}

// ---------- Portrait poem poster (export image) ----------

export interface PosterSpec {
  title: string;
  body: string;
  kicker: string;
  seed: string;
  branches?: number;
  accent?: string;
}

// Social sizes: post is Instagram portrait 4:5, story is 9:16
// (Story/Reels/TikTok), square is 1:1.
export type PosterFormat = 'post' | 'story' | 'square';
export const POSTER_SIZES: Record<PosterFormat, { w: number; h: number }> = {
  post: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
  square: { w: 1080, h: 1080 },
};

// Wrap one body line for the poster measure, preserving stanza
// blank lines (rendered as extra space by the caller).
function posterLines(body: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const raw of body.split('\n')) {
    if (!raw.trim()) {
      out.push('');
      continue;
    }
    out.push(...wrapWords(raw.trim(), maxChars, 999));
  }
  return out;
}

export function posterSvg(spec: PosterSpec, format: PosterFormat = 'post'): string {
  const accent = spec.accent ?? '#D47B60';
  const { w: width, h: height } = POSTER_SIZES[format];
  const margin = 90;
  const titleFont = 56;
  const titleLines = wrapWords(spec.title.trim() || 'Untitled poem', 20, 3);
  const titleBlockHeight = titleLines.length * 68;

  // Fit the body into the fixed canvas: step the body size down
  // until every line fits above the footer. Clean type only, no
  // doodle on the export.
  let bodyFont = 35;
  let lines = posterLines(spec.body, 48);
  for (const candidate of [35, 32, 29, 26, 23, 20]) {
    bodyFont = candidate;
    const maxChars = Math.round(920 / (candidate * 0.5));
    lines = posterLines(spec.body, maxChars);
    const needed = 220 + titleBlockHeight + lines.length * candidate * 1.66;
    if (needed < height - 150) break;
  }
  const bodyLeading = Math.round(bodyFont * 1.66);

  const titleBlock = titleLines
    .map(
      (line, i) =>
        `<text x="${margin}" y="${196 + i * 68}" font-family="${SERIF}" font-size="${titleFont}" font-weight="bold" fill="#E9E8DF">${escapeXml(line)}</text>`,
    )
    .join('');
  const bodyStart = 196 + titleBlockHeight + 24;
  const bodyBlock = lines
    .map((line, i) =>
      line
        ? `<text x="${margin}" y="${bodyStart + i * bodyLeading}" font-family="${SERIF}" font-size="${bodyFont}" fill="#E9E8DF">${escapeXml(line)}</text>`
        : '',
    )
    .join('');
  const footerY = height - 84;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#151B1B"/>
  <rect width="${width}" height="10" fill="${accent}"/>
  <text x="${margin}" y="104" font-family="${SANS}" font-size="26" letter-spacing="2" fill="#929A94">${escapeXml(spec.kicker)}</text>
  ${titleBlock}
  ${bodyBlock}
  <text x="${margin}" y="${footerY}" font-family="${SANS}" font-size="25" fill="#929A94">Prabin Panta (Nefas Dei) · CC BY-SA 4.0 · prabinpanta.com.np</text>
</svg>`;
}

export async function posterPng(spec: PosterSpec, format: PosterFormat = 'post'): Promise<Uint8Array> {
  const png = await sharp(Buffer.from(posterSvg(spec, format), 'utf8')).png().toBuffer();
  return new Uint8Array(png);
}
