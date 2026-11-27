export interface PdfExtractionResult {
  ok: boolean;
  error?: string;
  fileName: string;
  pageCount: number;
  extractedPages: number;
  byteLength: number;
  text: string;
  truncated: boolean;
}

const MAX_PDF_BYTES = 12 * 1024 * 1024;
const MAX_PDF_PAGES = 25;
const MAX_EXTRACTED_CHARS = 45000;

export async function extractLocalNonCopyrightedPdf(
  file: File,
  copyrightConfirmed: boolean,
): Promise<PdfExtractionResult> {
  if (!copyrightConfirmed) {
    return {
      ok: false,
      error:
        'Copyright confirmation required: confirm the PDF is non-copyrighted or cleared for local extraction before parsing.',
      fileName: file.name,
      pageCount: 0,
      extractedPages: 0,
      byteLength: file.size,
      text: '',
      truncated: false,
    };
  }
  if (file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      error: `PDF exceeds the local browser extraction limit (${Math.round(MAX_PDF_BYTES / (1024 * 1024))} MB) to protect low-storage devices.`,
      fileName: file.name,
      pageCount: 0,
      extractedPages: 0,
      byteLength: file.size,
      text: '',
      truncated: false,
    };
  }

  try {
    const buffer = await file.arrayBuffer();
    const pdfjs = await import('pdfjs-dist');
    // Use fake/inline worker safely so offline PWA execution never stalls on external CDN worker URLs
    if (pdfjs.GlobalWorkerOptions) {
      pdfjs.GlobalWorkerOptions.workerSrc = '';
    }

    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
    } as Parameters<typeof pdfjs.getDocument>[0]);
    const doc = await loadingTask.promise;
    const pageCount = doc.numPages;
    const pagesToRead = Math.min(pageCount, MAX_PDF_PAGES);
    const parts: string[] = [];
    let charTotal = 0;
    let truncated = pageCount > MAX_PDF_PAGES;

    for (let p = 1; p <= pagesToRead; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const pageStr = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageStr) {
        const formatted = `[Page ${p}] ${pageStr}`;
        if (charTotal + formatted.length > MAX_EXTRACTED_CHARS) {
          parts.push(formatted.slice(0, Math.max(0, MAX_EXTRACTED_CHARS - charTotal)));
          truncated = true;
          break;
        }
        parts.push(formatted);
        charTotal += formatted.length;
      }
    }

    return {
      ok: true,
      fileName: file.name,
      pageCount,
      extractedPages: pagesToRead,
      byteLength: file.size,
      text: parts.join('\n\n'),
      truncated,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to extract text from PDF.',
      fileName: file.name,
      pageCount: 0,
      extractedPages: 0,
      byteLength: file.size,
      text: '',
      truncated: false,
    };
  }
}
