// Line-based diff between a parent poem/version and its fork.
// Build-time only, for showing what a version changed. The parent text
// itself is never modified : this only reads both bodies.

export type DiffLine =
  | { type: 'same'; text: string }
  | { type: 'add'; text: string }
  | { type: 'remove'; text: string };

function splitLines(body: string): string[] {
  const lines = body.split('\n');
  // A trailing newline terminates the last line; it is not an extra
  // blank line of its own.
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export function diffLines(parentBody: string, body: string): DiffLine[] {
  const a = splitLines(parentBody);
  const b = splitLines(body);
  const n = a.length;
  const m = b.length;

  // Longest-common-subsequence table.
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const segments: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      segments.push({ type: 'same', text: b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      segments.push({ type: 'remove', text: a[i] });
      i++;
    } else {
      segments.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < n) {
    segments.push({ type: 'remove', text: a[i] });
    i++;
  }
  while (j < m) {
    segments.push({ type: 'add', text: b[j] });
    j++;
  }
  return segments;
}

export function diffCounts(segments: DiffLine[]): { added: number; removed: number } {
  return {
    added: segments.filter((line) => line.type === 'add').length,
    removed: segments.filter((line) => line.type === 'remove').length,
  };
}

export function formatDiffSummary(segments: DiffLine[]): string {
  const { added, removed } = diffCounts(segments);
  const parts: string[] = [];
  if (added > 0) parts.push(`+${added}`);
  if (removed > 0) parts.push(`−${removed}`);
  return parts.length > 0 ? parts.join(' ') : 'no line changes';
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Unified inline HTML for reading a version on the poem itself:
// unchanged lines plain, added/changed lines in <mark class="diff-add">,
// removed lines struck through in <del class="diff-del">, all in
// parent-to-version order so the change reads inside the poem.
export function inlineDiffHtml(segments: DiffLine[]): string {
  return segments
    .map((line) => {
      if (line.type === 'add') {
        return line.text.trim() ? `<mark class="diff-add">${escapeHtml(line.text)}</mark>` : '';
      }
      if (line.type === 'remove') {
        return line.text.trim()
          ? `<del class="diff-del">${escapeHtml(line.text)}</del>`
          : `<del class="diff-del">&nbsp;</del>`;
      }
      return escapeHtml(line.text);
    })
    .join('\n');
}

// HTML for the version's own text: unchanged lines plain, added/changed
// lines wrapped in <mark>. Removed lines are listed separately by the
// page, so they never appear as part of the version body.
export function highlightedHtml(segments: DiffLine[]): string {
  return segments
    .filter((line) => line.type !== 'remove')
    .map((line) =>
      line.type === 'add' && line.text.trim()
        ? `<mark class="diff-add">${escapeHtml(line.text)}</mark>`
        : escapeHtml(line.text),
    )
    .join('\n');
}
