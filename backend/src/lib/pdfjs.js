let pdfjsPromise = null;

/**
 * Lazily loads `pdfjs-dist` legacy build for Node/serverless runtimes.
 * Keeps non-PDF endpoints fast/silent on cold start, attaches `pdf.worker.mjs`
 * so serverless bundlers (e.g. Vercel NFT) trace it reliably, and suppresses
 * optional `@napi-rs/canvas` polyfill warnings (only text/links are extracted).
 * @returns {Promise<typeof import('pdfjs-dist/legacy/build/pdf.mjs')>}
 */
export async function getPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      if (typeof globalThis.DOMMatrix === 'undefined') {
        globalThis.DOMMatrix = class DOMMatrix {};
      }
      if (typeof globalThis.ImageData === 'undefined') {
        globalThis.ImageData = class ImageData {};
      }
      if (typeof globalThis.Path2D === 'undefined') {
        globalThis.Path2D = class Path2D {};
      }

      const originalWarn = console.warn;
      console.warn = (...args) => {
        const msg = String(args[0] ?? '');
        if (
          msg.includes('@napi-rs/canvas') ||
          msg.includes('Cannot polyfill `DOMMatrix`') ||
          msg.includes('Cannot polyfill `ImageData`') ||
          msg.includes('Cannot polyfill `Path2D`')
        ) {
          return;
        }
        originalWarn.apply(console, args);
      };

      try {
        const [pdfjsLib, pdfWorker] = await Promise.all([
          import('pdfjs-dist/legacy/build/pdf.mjs'),
          import('pdfjs-dist/legacy/build/pdf.worker.mjs'),
        ]);
        if (!globalThis.pdfjsWorker && pdfWorker?.WorkerMessageHandler) {
          globalThis.pdfjsWorker = pdfWorker;
        }
        return pdfjsLib;
      } finally {
        console.warn = originalWarn;
      }
    })();
  }
  return pdfjsPromise;
}

