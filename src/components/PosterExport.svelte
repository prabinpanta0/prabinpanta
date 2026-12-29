<script lang="ts">
  import { tick } from 'svelte';
  import Download from '@lucide/svelte/icons/download';
  import RectangleHorizontal from '@lucide/svelte/icons/rectangle-horizontal';
  import RectangleVertical from '@lucide/svelte/icons/rectangle-vertical';

  interface Props {
    title: string;
    body: string;
    slug?: string;
    /** Collection the poem belongs to, drawn under the title. */
    collectionName?: string;
    /** Author line in the poster footer (left side). */
    credit?: string;
  }

  let {
    title,
    body,
    slug = 'poem',
    collectionName = '',
    credit = 'Prabin Panta (Nefas Dei)',
  }: Props = $props();

  // Two poster shapes, drawn in the browser at export time: portrait
  // 4:5 by default, landscape 4:3 on toggle. Nothing else changes
  // size, so the preview dialog only ever takes these two shapes.
  interface SizeCfg {
    W: number;
    H: number;
    PAD: number;
    GAP: number;
    TOP: number;
    BOTTOM: number;
  }
  const PORTRAIT: SizeCfg = { W: 1080, H: 1350, PAD: 80, GAP: 72, TOP: 240, BOTTOM: 1350 - 170 };
  const LANDSCAPE: SizeCfg = { W: 1440, H: 1080, PAD: 96, GAP: 96, TOP: 260, BOTTOM: 1080 - 176 };

  let portrait = $state(true);
  const cfg = $derived(portrait ? PORTRAIT : LANDSCAPE);

  const SERIF = 'Literata, Georgia, serif';
  const SANS = 'system-ui, sans-serif';

  // The poster follows the site theme it is exported from: same
  // hues, shades matching the light/dark tokens in global.css.
  const POSTER_THEMES = {
    dark: { bg: '#0F141C', fg: '#E7EAF0', muted: '#94A3BC', accent: '#FF6B4A' },
    light: { bg: '#F2EFE7', fg: '#151B24', muted: '#5B6472', accent: '#B4441C' },
  } as const;

  let dialog: HTMLDialogElement | undefined = $state(undefined);
  let canvas: HTMLCanvasElement | undefined = $state(undefined);

  function wrap(ctx: CanvasRenderingContext2D, line: string, max: number): string[] {
    const out: string[] = [];
    let cur = '';
    for (const word of line.split(' ')) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && ctx.measureText(next).width > max) {
        out.push(cur);
        cur = word;
      } else cur = next;
    }
    return [...out, cur];
  }

  // Lines of a column, with a blank line between stanzas
  const column = (ctx: CanvasRenderingContext2D, stanzas: string[], max: number): string[] =>
    stanzas.flatMap((s, i) => [
      ...(i ? [''] : []),
      ...s.split('\n').flatMap((l) => wrap(ctx, l, max)),
    ]);

  interface Layout {
    size: number;
    lh: number;
    height: number;
    cols: string[][];
    widths: number[];
  }

  function layout(
    ctx: CanvasRenderingContext2D,
    stanzas: string[],
    count: number,
    c: SizeCfg,
  ): Layout | null {
    const { W, PAD, GAP, TOP, BOTTOM } = c;
    const max = (W - PAD * 2 - GAP * (count - 1)) / count;
    let smallest: Layout | null = null;
    for (let size = 46; size >= 12; size--) {
      ctx.font = `${size}px ${SERIF}`;
      let cols = [column(ctx, stanzas, max)];
      if (count === 2) {
        const splits = stanzas.slice(1).map((_, i) => [
          column(ctx, stanzas.slice(0, i + 1), max),
          column(ctx, stanzas.slice(i + 1), max),
        ]);
        const tallest = (c: string[][]) => Math.max(...c.map((x) => x.length));
        cols = splits.sort((a, b) => tallest(a) - tallest(b))[0] ?? cols;
      }
      const lh = size * 1.5;
      const height = Math.max(...cols.map((c) => c.length)) * lh;
      const widths = cols.map((c) => Math.max(...c.map((l) => ctx.measureText(l).width)));
      smallest = { size, lh, height, cols, widths };
      if (height <= BOTTOM - TOP) return smallest;
    }
    // Even the smallest size overflows: use it anyway rather than
    // drawing nothing. Long poems simply run close to the footer.
    return smallest;
  }

  async function draw() {
    if (!canvas) return;
    await Promise.all([
      document.fonts.load('46px Literata'),
      document.fonts.load('700 72px Literata'),
    ]).catch(() => {});
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { W, H, PAD, GAP, TOP, BOTTOM } = cfg;
    const pt =
      document.documentElement.dataset.theme === 'light'
        ? POSTER_THEMES.light
        : POSTER_THEMES.dark;
    const stanzas = body.trim().split(/\n\s*\n/);

    const one = layout(ctx, stanzas, 1, cfg);
    const two = stanzas.length > 1 ? layout(ctx, stanzas, 2, cfg) : null;
    const l = two && (!one || two.size > one.size * 1.15) ? two : one;
    if (!l) return;

    ctx.fillStyle = pt.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pt.accent;
    ctx.fillRect(0, 0, W, 12);

    const displayTitle = title.trim();
    // Step the title down instead of letting fillText squash it
    // horizontally when a long title does not fit on one line.
    let titleSize = 72;
    ctx.font = `700 ${titleSize}px ${SERIF}`;
    while (displayTitle && titleSize > 36 && ctx.measureText(displayTitle).width > W - PAD * 2) {
      titleSize -= 4;
      ctx.font = `700 ${titleSize}px ${SERIF}`;
    }
    const titleWidth = displayTitle ? ctx.measureText(displayTitle).width : 0;
    const textWidth =
      l.widths.reduce((a, b) => a + b, 0) + GAP * (l.cols.length - 1);
    const x0 = Math.max(PAD, (W - Math.max(titleWidth, textWidth)) / 2);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pt.fg;
    if (displayTitle) {
      ctx.fillText(displayTitle, x0, PAD);
    }

    const collection = collectionName.trim();
    if (collection) {
      ctx.font = `30px ${SANS}`;
      ctx.fillStyle = pt.muted;
      ctx.fillText(collection, x0, PAD + (displayTitle ? titleSize + 16 : 36));
      ctx.font = `${l.size}px ${SERIF}`;
      ctx.fillStyle = pt.fg;
    }

    ctx.font = `${l.size}px ${SERIF}`;
    const y0 = TOP + (BOTTOM - TOP - l.height) / 2;
    let x = x0;
    l.cols.forEach((col, i) => {
      col.forEach((line, n) => ctx.fillText(line, x, y0 + n * l.lh));
      x += l.widths[i] + GAP;
    });

    // Footer attribution at a readable size: author on the left,
    // licence and site on the right. It spans the fixed page
    // margins (not the centred text block, which squeezed the two
    // sides together in portrait) and steps down until both sides
    // fit with a gap, so long names never overlap the licence.
    // This is the only footer text in the PNG; the canvas carries
    // no watermark and no metadata.
    const licence = 'CC BY-SA 4.0 · prabinpanta.com.np';
    let footerSize = 30;
    ctx.font = `${footerSize}px ${SANS}`;
    while (
      footerSize > 20 &&
      ctx.measureText(credit).width + ctx.measureText(licence).width + 48 > W - PAD * 2
    ) {
      footerSize -= 2;
      ctx.font = `${footerSize}px ${SANS}`;
    }
    ctx.fillStyle = pt.muted;
    ctx.fillText(credit, PAD, H - 108);
    ctx.textAlign = 'right';
    ctx.fillText(licence, W - PAD, H - 108);
    ctx.textAlign = 'left';
  }

  async function open() {
    if (!dialog) return;
    // Lock background scroll while the preview is open, so wheel
    // and touch only ever scroll the dialog itself.
    document.documentElement.style.overflow = 'hidden';
    dialog.addEventListener(
      'close',
      () => {
        document.documentElement.style.overflow = '';
      },
      { once: true },
    );
    dialog.showModal();
    await draw();
  }

  async function toggleOrientation() {
    portrait = !portrait;
    await tick();
    await draw();
  }

  function download() {
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }
</script>

<button type="button" class="poster-trigger" onclick={open} aria-haspopup="dialog">
  <span aria-hidden="true"><Download size={16} /></span> Share as image
</button>

<dialog
  bind:this={dialog}
  class="is-{cfg.W > cfg.H ? 'landscape' : 'portrait'}"
  aria-label="Poem poster"
  onclick={(e) => dialog && e.target === dialog && dialog.close()}
>
  <div class="panel">
    <canvas bind:this={canvas} width={cfg.W} height={cfg.H} aria-label={`Poster of ${title}`}></canvas>
    <div class="actions">
      <button
        type="button"
        class="orientation-btn"
        onclick={toggleOrientation}
        aria-label={portrait ? 'Show landscape poster' : 'Show portrait poster'}
        title={portrait ? 'Show landscape poster' : 'Show portrait poster'}
      >
        {#if portrait}
          <RectangleHorizontal size={18} aria-hidden="true" />
        {:else}
          <RectangleVertical size={18} aria-hidden="true" />
        {/if}
      </button>
      <button type="button" onclick={() => dialog?.close()}>Close</button>
      <button type="button" class="primary" onclick={download}>Download PNG</button>
    </div>
  </div>
</dialog>

<style>
  /* Text action, not a pill button (see PoemArticle). */
  .poster-trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    padding: 0.4rem 0.1rem;
    border: 0;
    background: transparent;
    color: var(--fg);
    font: inherit;
    font-size: var(--fs-small);
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    flex: none;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.18em;
  }

  .poster-trigger:hover {
    text-decoration-thickness: 2px;
  }

  dialog {
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg);
    color: var(--fg);
    /* Fixed size per orientation, never scrollable: the canvas
       scales inside it and the downloaded PNG carries the full
       resolution. The dvh terms only engage on short screens so
       the fixed dialog is never clipped by the viewport. */
    width: min(92vw, 800px, 82dvh);
    overflow: hidden;
  }
  dialog.is-portrait {
    width: min(92vw, 480px, 54dvh);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 0.75);
  }
  .panel {
    padding: 1rem;
  }
  canvas {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 3px;
    background: var(--bg);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 1rem;
  }
  .actions button {
    font: inherit;
    min-height: 2.75rem;
    padding: 0.6rem 1rem;
    border-radius: 3px;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--fg);
    cursor: pointer;
  }
  .actions button:hover {
    border-color: var(--muted);
  }
  .actions .orientation-btn {
    margin-right: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    padding: 0.6rem 0;
  }
  /* Keep all three actions on one row inside the fixed phone-width
     dialog (system sans metrics vary; padding was enough to wrap). */
  @media (max-width: 30rem) {
    .actions {
      gap: 0.4rem;
    }
    .actions button {
      padding: 0.55rem 0.7rem;
      font-size: 0.95rem;
    }
    .actions .orientation-btn {
      width: 2.5rem;
      padding: 0.55rem 0;
    }
  }
  .actions .primary {
    background: var(--words);
    border-color: var(--words);
    color: var(--bg);
    font-weight: 600;
  }
</style>
