export type PdfErrorCode =
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'EMPTY_FILE'
  | 'PASSWORD_PROTECTED'
  | 'CORRUPTED_PDF'
  | 'SCANNED_OR_EMPTY_PDF'
  | 'EXTRACTION_FAILED';

export class PdfExtractionError extends Error {
  public readonly statusCode: number;
  public readonly code: PdfErrorCode;

  constructor(message: string, statusCode: number, code: PdfErrorCode) {
    super(message);
    this.name = 'PdfExtractionError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface PdfExtractionResult {
  text: string;
  pages: number;
  wordCount: number;
  charCount: number;
}

export const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
const MIN_READABLE_CHARS = 20;

interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
}

function hasPdfMagicHeader(buffer: Buffer): boolean {
  const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024));
  return headerSlice.includes(Buffer.from('%PDF-'));
}

function countWordsUnicode(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function cleanPageText(items: PdfTextItem[]): string {
  const parts: string[] = [];
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    const chunk = item.str;
    if (chunk.length > 0) {
      parts.push(chunk);
    }
    if (item.hasEOL) {
      parts.push('\n');
    } else if (chunk.length > 0 && !chunk.endsWith(' ') && !chunk.endsWith('\n')) {
      parts.push(' ');
    }
  }

  return parts
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Extracts readable text from a PDF Buffer using Mozilla's pdfjs-dist legacy Node build.
 * Distinguishes empty, invalid, corrupted, password-protected, and scanned/image-only PDFs.
 * Does NOT perform OCR.
 */
export async function extractTextFromPdfBuffer(
  buffer: Buffer,
  fileName = 'document.pdf',
): Promise<PdfExtractionResult> {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new PdfExtractionError(
      'The uploaded PDF file is empty (0 bytes).',
      400,
      'EMPTY_FILE',
    );
  }

  if (buffer.length > MAX_PDF_BYTES) {
    throw new PdfExtractionError(
      `PDF file exceeds the maximum allowed size of ${Math.round(MAX_PDF_BYTES / (1024 * 1024))} MB.`,
      413,
      'FILE_TOO_LARGE',
    );
  }

  if (!hasPdfMagicHeader(buffer)) {
    throw new PdfExtractionError(
      `"${fileName}" is not a valid PDF file (missing PDF header).`,
      400,
      'INVALID_FILE_TYPE',
    );
  }

  let pdfjsLib: typeof import('pdfjs-dist/legacy/build/pdf.mjs');
  try {
    pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch (err) {
    console.error('Failed to load pdfjs-dist:', err instanceof Error ? err.message : err);
    throw new PdfExtractionError(
      'PDF parser library (pdfjs-dist) is not available on the server. Run "npm install" and restart the server.',
      500,
      'EXTRACTION_FAILED',
    );
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
    verbosity: 0,
  });

  try {
    const pdfDoc = await loadingTask.promise;
    const totalPages = pdfDoc.numPages;

    if (!totalPages || totalPages < 1) {
      throw new PdfExtractionError(
        'This PDF contains no pages.',
        422,
        'SCANNED_OR_EMPTY_PDF',
      );
    }

    const pageSections: string[] = [];
    let totalReadableChars = 0;

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        const cleaned = cleanPageText(textContent.items as PdfTextItem[]);
        if (cleaned.length > 0) {
          totalReadableChars += cleaned.replace(/\s+/g, '').length;
          pageSections.push(
            totalPages > 1 ? `--- Page ${pageNum} ---\n${cleaned}` : cleaned,
          );
        }
      } finally {
        page.cleanup();
      }
    }

    if (totalReadableChars < MIN_READABLE_CHARS) {
      throw new PdfExtractionError(
        'No readable text could be extracted from this PDF. It appears to be scanned, image-only, or blank. OCR is not supported in this version — please upload a text-based PDF or paste your lecture notes manually.',
        422,
        'SCANNED_OR_EMPTY_PDF',
      );
    }

    const fullText = pageSections.join('\n\n').trim();
    return {
      text: fullText,
      pages: totalPages,
      wordCount: countWordsUnicode(fullText),
      charCount: fullText.length,
    };
  } catch (err) {
    if (err instanceof PdfExtractionError) {
      throw err;
    }

    const errorObj = err as { name?: string; message?: string; code?: number } | null;
    const name = errorObj?.name ?? '';
    const message = (errorObj?.message ?? '').toLowerCase();

    if (
      name === 'PasswordException' ||
      message.includes('password') ||
      errorObj?.code === 1 ||
      errorObj?.code === 2
    ) {
      throw new PdfExtractionError(
        'This PDF is password-protected. Please remove the password protection and upload it again.',
        422,
        'PASSWORD_PROTECTED',
      );
    }

    if (
      name === 'InvalidPDFException' ||
      name === 'FormatError' ||
      name === 'UnexpectedResponseException' ||
      message.includes('invalid pdf') ||
      message.includes('corrupt') ||
      message.includes('xref')
    ) {
      throw new PdfExtractionError(
        'This PDF file appears to be corrupted or unreadable. Please re-export it or try another file.',
        400,
        'CORRUPTED_PDF',
      );
    }

    console.error('Unexpected PDF extraction error:', name || 'Error', errorObj?.message ?? '');
    throw new PdfExtractionError(
      'Unable to extract text from this PDF file. Please verify the file is a valid, text-based PDF.',
      500,
      'EXTRACTION_FAILED',
    );
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // Ignore cleanup errors on already-failed loading tasks
    }
  }
}
