import { getPdfJs } from '../lib/pdfjs.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

const Y_BUCKET_TOLERANCE = 3;

/**
 * Reconstructs reading-order text lines from pdfjs textContent items
 * by bucketing on baseline Y coordinate and sorting left-to-right by X.
 * @param {Array<object>} items
 * @returns {Array<{ text: string, y: number, minX: number, maxX: number }>}
 */
function buildPageLines(items) {
  const rows = [];

  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue;
    const str = item.str;
    if (!str.trim() && str !== ' ') continue;

    const tx = item.transform || [1, 0, 0, 1, 0, 0];
    const x = tx[4] ?? 0;
    const y = tx[5] ?? 0;
    const width = item.width ?? 0;

    let row = rows.find((r) => Math.abs(r.y - y) <= Y_BUCKET_TOLERANCE);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({ str, x, width, hasEOL: Boolean(item.hasEOL) });
  }

  // Top-to-bottom in PDF coordinate space (higher Y is higher on page)
  rows.sort((a, b) => b.y - a.y);

  return rows
    .map((row) => {
      row.items.sort((a, b) => a.x - b.x);
      let line = '';
      let prevEndX = null;

      for (const piece of row.items) {
        if (prevEndX !== null && piece.x - prevEndX > 2.5 && !line.endsWith(' ') && !piece.str.startsWith(' ')) {
          line += ' ';
        }
        line += piece.str;
        prevEndX = piece.x + piece.width;
      }

      const cleaned = line
        .replace(/\u2022|\u25cf|\u25aa|\u2043/g, '- ')
        .replace(/\s+/g, ' ')
        .trim();

      const minX = row.items[0]?.x ?? 0;
      const last = row.items[row.items.length - 1];
      const maxX = last ? last.x + last.width : minX;

      return { text: cleaned, y: row.y, minX, maxX };
    })
    .filter((r) => r.text.length > 0);
}

/**
 * Finds the nearest text snippet near a PDF link annotation rectangle.
 * @param {Array<object>} textItems
 * @param {Array<number>} rect
 * @returns {string}
 */
function findAnchorTextNearRect(textItems, rect) {
  if (!Array.isArray(rect) || rect.length < 4) return '';
  const [rx1, ry1, rx2, ry2] = rect;
  const pad = 6;

  const overlapping = [];
  for (const item of textItems) {
    if (!item?.str?.trim()) continue;
    const tx = item.transform || [1, 0, 0, 1, 0, 0];
    const x = tx[4] ?? 0;
    const y = tx[5] ?? 0;
    const w = item.width ?? 0;
    const h = item.height || 10;

    const overlapsX = x + w >= rx1 - pad && x <= rx2 + pad;
    const overlapsY = y + h >= ry1 - pad && y <= ry2 + pad;
    if (overlapsX && overlapsY) {
      overlapping.push({ x, str: item.str });
    }
  }

  overlapping.sort((a, b) => a.x - b.x);
  return overlapping.map((o) => o.str).join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Extracts reading-order text and hyperlink annotations from a PDF buffer using pdfjs-dist legacy.
 * @param {Buffer} buffer
 * @returns {Promise<{ text: string, links: Array<{ url: string, anchorText: string, page: number }>, pageCount: number }>}
 */
export async function extractPdfContent(buffer) {
  let doc;
  try {
    const pdfjsLib = await getPdfJs();
    const task = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });
    doc = await task.promise;
  } catch {
    throw new AppError(ERROR_CODES.PDF_PARSE_FAILED);
  }

  try {
    const pageCount = doc.numPages || 0;
    const pageTexts = [];
    const links = [];
    const seenLinkKeys = new Set();

    for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
      const page = await doc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const lines = buildPageLines(textContent.items || []);
      pageTexts.push(lines.map((l) => l.text).join('\n'));

      const annotations = await page.getAnnotations();
      for (const annot of annotations) {
        if (annot?.subtype === 'Link' && typeof annot.url === 'string' && annot.url.trim()) {
          const url = annot.url.trim();
          const anchorText = findAnchorTextNearRect(textContent.items || [], annot.rect);
          const key = `${url}::${anchorText}`;
          if (!seenLinkKeys.has(key)) {
            seenLinkKeys.add(key);
            links.push({ url, anchorText, page: pageNum });
          }
        }
      }
    }

    const fullText = pageTexts.join('\n\n').trim();
    if (fullText.length < 100) {
      throw new AppError(ERROR_CODES.NO_EXTRACTABLE_TEXT);
    }

    return {
      text: fullText,
      links,
      pageCount,
    };
  } finally {
    await doc.destroy();
  }
}

