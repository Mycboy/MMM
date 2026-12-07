import {
  cleanExtractedText,
  countWords,
  detectChapters,
} from '../utils/chapterDetector.js';

const SUPPORTED_EXTENSIONS = new Set(['txt', 'docx', 'pdf']);

function yieldToMain() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) {
    return '0 B';
  }
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function detectFileType(file) {
  if (!file || typeof file.name !== 'string') return null;

  const parts = file.name.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts.pop() : '';

  if (ext === 'doc') {
    throw new Error(
      'Legacy .doc files are not supported. Please save your document as .docx, .pdf, or .txt.',
    );
  }

  if (SUPPORTED_EXTENSIONS.has(ext)) {
    return ext;
  }

  if (file.type === 'text/plain') return 'txt';
  if (file.type === 'application/pdf') return 'pdf';
  if (
    file.type ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }

  throw new Error(
    'Unsupported file format. Please upload a .pdf, .docx, or .txt file.',
  );
}

function extractPdfPageText(textContent) {
  const items = textContent?.items || [];
  if (items.length === 0) return '';

  const lines = [];
  let currentLine = '';
  let prevY = null;

  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    const text = item.str;
    const y = Array.isArray(item.transform) ? item.transform[5] : null;

    if (prevY !== null && y !== null) {
      const deltaY = Math.abs(prevY - y);
      if (deltaY > 4) {
        if (currentLine.trim()) {
          lines.push(currentLine.trimEnd());
        }
        if (deltaY > 18) {
          lines.push('');
        }
        currentLine = '';
      }
    }

    if (text) {
      if (
        currentLine &&
        !currentLine.endsWith(' ') &&
        !text.startsWith(' ')
      ) {
        currentLine += ' ';
      }
      currentLine += text;
    }

    if (item.hasEOL) {
      lines.push(currentLine.trimEnd());
      currentLine = '';
    }

    if (y !== null) {
      prevY = y;
    }
  }

  if (currentLine.trim()) {
    lines.push(currentLine.trimEnd());
  }

  return lines.join('\n');
}

async function extractTextFromTxt(file, onProgress) {
  onProgress?.({ percent: 30, stage: 'Reading text file...' });
  const raw = await file.text();
  onProgress?.({ percent: 80, stage: 'Formatting paragraphs...' });
  return raw;
}

async function extractTextFromDocx(file, onProgress) {
  onProgress?.({ percent: 25, stage: 'Loading Word document processor...' });
  const arrayBuffer = await file.arrayBuffer();

  try {
    const mammothModule = await import('mammoth');
    const mammoth = mammothModule.default || mammothModule;

    onProgress?.({ percent: 60, stage: 'Extracting text from DOCX...' });
    const options = globalThis.Buffer
      ? { arrayBuffer, buffer: globalThis.Buffer.from(arrayBuffer) }
      : { arrayBuffer };
    const result = await mammoth.extractRawText(options);
    return result?.value || '';
  } catch {
    throw new Error(
      'Unable to read this .docx file. It may be corrupted or password-protected.',
    );
  }
}

async function extractTextFromPdf(file, onProgress) {
  onProgress?.({ percent: 15, stage: 'Loading PDF processor...' });
  const arrayBuffer = await file.arrayBuffer();

  let pdf = null;
  try {
    const [pdfjsLib, workerModule] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);

    pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
    });
    pdf = await loadingTask.promise;
  } catch (error) {
    if (error?.name === 'PasswordException') {
      throw new Error(
        'This PDF is password-protected. Please remove the password and try again.',
      );
    }
    throw new Error(
      'Unable to read this PDF file. It may be corrupted or unsupported.',
    );
  }

  if (!pdf || pdf.numPages === 0) {
    throw new Error('This PDF contains no pages.');
  }

  const pageTexts = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = extractPdfPageText(content);
    if (pageText.trim()) {
      pageTexts.push(pageText);
    }

    const percent = 20 + Math.round((pageNum / pdf.numPages) * 65);
    onProgress?.({
      percent,
      stage: `Extracting text from page ${pageNum} of ${pdf.numPages}...`,
    });

    if (pageNum % 5 === 0) {
      await yieldToMain();
    }
  }

  const combined = pageTexts.join('\n\n').trim();
  const hasReadableChars =
    /[a-zA-Z0-9\u00C0-\u024F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(
      combined,
    );

  if (!combined || !hasReadableChars) {
    throw new Error(
      'No selectable text was found in this PDF. Only text-based PDFs are supported currently (scanned or image-only PDFs require OCR).',
    );
  }

  return combined;
}

export async function parseDocumentFile(file, onProgress) {
  if (!file) {
    throw new Error('Please choose a file to upload.');
  }

  const fileType = detectFileType(file);

  if (file.size === 0) {
    throw new Error('The uploaded file is empty.');
  }

  onProgress?.({ percent: 10, stage: 'Validating document...' });

  let rawText = '';
  if (fileType === 'txt') {
    rawText = await extractTextFromTxt(file, onProgress);
  } else if (fileType === 'docx') {
    rawText = await extractTextFromDocx(file, onProgress);
  } else if (fileType === 'pdf') {
    rawText = await extractTextFromPdf(file, onProgress);
  }

  const cleanedText = cleanExtractedText(rawText);
  if (!cleanedText) {
    throw new Error(
      fileType === 'pdf'
        ? 'No selectable text was found in this PDF. Only text-based PDFs are supported currently.'
        : 'No readable text was found in this document.',
    );
  }

  onProgress?.({ percent: 90, stage: 'Detecting chapters...' });
  await yieldToMain();

  const chapters = detectChapters(cleanedText);
  const wordCount = countWords(cleanedText);

  onProgress?.({ percent: 100, stage: 'Complete' });

  return {
    originalFileName: file.name,
    fileType,
    fileSize: file.size,
    extractedText: cleanedText,
    chapters,
    wordCount,
  };
}

export function parsePastedStory(rawText) {
  const cleanedText = cleanExtractedText(rawText);
  if (!cleanedText) {
    throw new Error('Please paste your story text before importing.');
  }

  const chapters = detectChapters(cleanedText);
  const wordCount = countWords(cleanedText);

  return {
    originalFileName: 'Pasted Manuscript',
    fileType: 'text',
    extractedText: cleanedText,
    chapters,
    wordCount,
  };
}
