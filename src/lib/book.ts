import { chaptersFor, poemLabel, type Poem, type PoemCollection } from './content';

// Build-time book downloads. A collection's PDF and EPUB are generated
// from the poems as they exist at build time, so the files can never
// drift from the site and nothing needs uploading through the CMS.
// Both formats are written by hand here (built-in PDF fonts, stored
// ZIP entries for EPUB) to keep the dependency list empty.

const BOOK_AUTHOR = 'Prabin Panta (Nefas Dei)';
const BOOK_LICENCE = 'Licensed under CC BY-SA 4.0: share, adapt, and copy with credit to the author and under the same licence.';

function poemTitle(poem: Poem): string {
  return poemLabel(poem) || 'Untitled';
}

// ---------- shared text helpers ----------

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Wrap long lines for the monospace-free serif PDF body. Poem lines
// are usually short; this only folds the rare long one.
function wrapLine(line: string, width: number): string[] {
  if (line.length <= width) return [line];
  const out: string[] = [];
  let rest = line;
  while (rest.length > width) {
    let cut = rest.lastIndexOf(' ', width);
    if (cut < width * 0.4) cut = width;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^ /, '');
  }
  if (rest) out.push(rest);
  return out;
}

function bodyLines(body: string, width = 72): string[] {
  return body.split('\n').flatMap((line) => wrapLine(line, width));
}

// ---------- PDF ----------

// Standard PDF fonts only cover Latin-1. Fold typographic punctuation
// the poems use into ASCII equivalents rather than dropping meaning.
function pdfSafe(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function pdfEscape(text: string): string {
  return pdfSafe(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

interface PdfLine {
  text: string;
  font: 'F1' | 'F2';
  size: number;
  gap: number; // extra space above, in points
}

function collectPdfLines(collection: PoemCollection, items: Poem[]): PdfLine[] {
  const lines: PdfLine[] = [];
  const push = (text: string, font: PdfLine['font'], size: number, gap = 0) =>
    lines.push({ text, font, size, gap });

  push(collection.data.title, 'F2', 26, 120);
  push(`by ${BOOK_AUTHOR}`, 'F1', 14, 18);
  push(BOOK_LICENCE, 'F1', 11, 60);

  const intro = (collection.data.intro ?? '').trim();
  if (intro) {
    for (const paragraph of intro.split(/\n\s*\n/)) {
      for (const line of wrapLine(paragraph.trim(), 72)) push(line, 'F1', 12, line === paragraph.trim().split('\n')[0] ? 14 : 0);
    }
  }

  for (const chapter of chaptersFor(collection, items)) {
    if (chapter.label) push(`Chapter ${chapter.label}`, 'F2', 16, 36);
    for (const poem of chapter.poems) {
      push(poemTitle(poem), 'F2', 15, 30);
      for (const line of bodyLines(poem.data.body)) push(line, 'F1', 12, line === '' ? 6 : 0);
    }
  }
  push('End of collection.', 'F1', 12, 36);
  return lines;
}

export function buildCollectionPdf(collection: PoemCollection, items: Poem[]): Uint8Array {
  const all = collectPdfLines(collection, items);
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 64;
  // Paginate by real consumed height (gap + leading), so a heading
  // near the bottom moves to the next page instead of being lost.
  const usable = pageHeight - margin * 2;
  const pages: PdfLine[][] = [];
  let current: PdfLine[] = [];
  let used = 0;
  for (const line of all) {
    const cost = (current.length === 0 ? 0 : line.gap) + line.size * 1.45;
    if (current.length > 0 && used + cost > usable) {
      pages.push(current);
      current = [];
      used = 0;
    }
    current.push(current.length === 0 ? { ...line, gap: 0 } : line);
    used += cost;
  }
  if (current.length > 0) pages.push(current);

  // Object table: 1 catalog, 2 pages, 3 font F1, 4 font F2, then per
  // page a page object and a content object.
  const objects: string[] = [];
  const pageObjectIds: number[] = [];
  const contentStart = 5;

  const pageStreams = pages.map((page) => {
    let y = pageHeight - margin;
    const ops: string[] = [];
    for (const line of page) {
      y -= line.gap;
      const leading = line.size * 1.45;
      y -= leading;
      if (y < margin) break;
      ops.push(
        `BT /${line.font} ${line.size} Tf 1 0 0 1 ${margin} ${y.toFixed(1)} Tm (${pdfEscape(line.text)}) Tj ET`,
      );
    }
    return ops.join('\n');
  });

  pages.forEach((_, i) => pageObjectIds.push(contentStart + i * 2));

  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(
    `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`,
  );
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  pages.forEach((_, i) => {
    const pageId = pageObjectIds[i];
    const contentId = pageId + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    const stream = pageStreams[i];
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  // All content is ASCII after pdfSafe, so byte length equals length.
  return new TextEncoder().encode(pdf);
}

// ---------- EPUB (stored ZIP, no compression needed) ----------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function zipStore(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0, true);
    local.setUint16(8, 0, true); // stored, no compression
    local.setUint16(10, 0, true);
    local.setUint16(12, 0, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, entry.data.length, true);
    local.setUint32(22, entry.data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    const localBytes = new Uint8Array(local.buffer);
    chunks.push(localBytes, name, entry.data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, 0, true);
    cen.setUint16(14, 0, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, entry.data.length, true);
    cen.setUint32(24, entry.data.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);

    offset += localBytes.length + name.length + entry.data.length;
  }

  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  const out = new Uint8Array(offset + centralSize + 22);
  let pos = 0;
  for (const part of [...chunks, ...central, new Uint8Array(end.buffer)]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

function xhtmlPage(title: string, bodyHtml: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${escapeXml(title)}</title></head><body>${bodyHtml}</body></html>\n`;
}

export function buildCollectionEpub(collection: PoemCollection, items: Poem[]): Uint8Array {
  const encoder = new TextEncoder();
  const chapters = chaptersFor(collection, items);
  const bookId = `urn:prabinpanta:collection:${collection.id}`;

  const chapterFiles = chapters.map((chapter, i) => {
    const heading = chapter.label ? `<h1>Chapter ${escapeXml(chapter.label)}</h1>` : '';
    const poemsHtml = chapter.poems
      .map(
        (poem) =>
          `<section><h2>${escapeXml(poemTitle(poem))}</h2><p style="white-space: pre-wrap;">${escapeXml(poem.data.body)}</p></section>`,
      )
      .join('\n');
    return {
      name: `chapter-${i + 1}.xhtml`,
      title: chapter.label ? `Chapter ${chapter.label}` : collection.data.title,
      xhtml: xhtmlPage(
        chapter.label ? `Chapter ${chapter.label}` : collection.data.title,
        `${heading}${poemsHtml}`,
      ),
    };
  });

  const intro = (collection.data.intro ?? '').trim();
  const introFile = intro
    ? {
        name: 'intro.xhtml',
        title: 'Introduction',
        xhtml: xhtmlPage(
          'Introduction',
          intro
            .split(/\n\s*\n/)
            .map((p) => `<p>${escapeXml(p.trim())}</p>`)
            .join(''),
        ),
      }
    : null;

  const titleXhtml = xhtmlPage(
    collection.data.title,
    `<h1>${escapeXml(collection.data.title)}</h1><p>by ${escapeXml(BOOK_AUTHOR)}</p><p>${escapeXml(BOOK_LICENCE)}</p>`,
  );

  const manifestItems = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="title-page" href="title.xhtml" media-type="application/xhtml+xml"/>',
    ...(introFile ? ['<item id="intro" href="intro.xhtml" media-type="application/xhtml+xml"/>'] : []),
    ...chapterFiles.map(
      (f, i) => `<item id="chapter-${i + 1}" href="${f.name}" media-type="application/xhtml+xml"/>`,
    ),
  ].join('');

  const spineItems = [
    '<itemref idref="title-page"/>',
    ...(introFile ? ['<itemref idref="intro"/>'] : []),
    ...chapterFiles.map((_, i) => `<itemref idref="chapter-${i + 1}"/>`),
  ].join('');

  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${escapeXml(bookId)}</dc:identifier>
<dc:title>${escapeXml(collection.data.title)}</dc:title>
<dc:creator>${escapeXml(BOOK_AUTHOR)}</dc:creator>
<dc:language>en</dc:language>
</metadata>
<manifest>${manifestItems}</manifest>
<spine>${spineItems}</spine>
</package>
`;

  const navLinks = [
    '<li><a href="title.xhtml">Title page</a></li>',
    ...(introFile ? ['<li><a href="intro.xhtml">Introduction</a></li>'] : []),
    ...chapterFiles.map(
      (f, i) => `<li><a href="${f.name}">${escapeXml(f.title)}</a></li>`,
    ),
  ].join('');

  const navXhtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>Contents</title></head>
<body><nav epub:type="toc"><h1>Contents</h1><ol>${navLinks}</ol></nav></body>
</html>
`;

  const container = `<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
`;

  const entries: ZipEntry[] = [
    { name: 'mimetype', data: encoder.encode('application/epub+zip') },
    { name: 'META-INF/container.xml', data: encoder.encode(container) },
    { name: 'OEBPS/content.opf', data: encoder.encode(opf) },
    { name: 'OEBPS/nav.xhtml', data: encoder.encode(navXhtml) },
    { name: 'OEBPS/title.xhtml', data: encoder.encode(titleXhtml) },
  ];
  if (introFile) entries.push({ name: `OEBPS/${introFile.name}`, data: encoder.encode(introFile.xhtml) });
  for (const f of chapterFiles) entries.push({ name: `OEBPS/${f.name}`, data: encoder.encode(f.xhtml) });

  return zipStore(entries);
}
