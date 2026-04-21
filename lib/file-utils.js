import { PDFParse } from 'pdf-parse';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { extractTextWithGeminiVision } from '@/app/lib/gemini';

function configurePdfWorker() {
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, 'node_modules', 'pdf-parse', 'dist', 'pdf-parse', 'esm', 'pdf.worker.mjs'),
    path.join(cwd, 'node_modules', 'pdf-parse', 'dist', 'pdf-parse', 'cjs', 'pdf.worker.mjs'),
    path.join(cwd, 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs'),
  ];

  const workerPath = candidates.find((filePath) => existsSync(filePath));
  if (workerPath) {
    PDFParse.setWorker(pathToFileURL(workerPath).href);
  }
}

function normalizeTextBlock(text = '') {
  return String(text || '')
    .replace(/\u0000/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

async function ocrPdfScreenshots(parser) {
  try {
    const rendered = await parser.getScreenshot({
      first: 2,
      scale: 1.5,
      imageDataUrl: false,
      imageBuffer: true,
    });

    const pages = Array.isArray(rendered?.pages) ? rendered.pages : [];
    if (!pages.length) return '';

    const ocrChunks = [];
    for (const page of pages) {
      const pageBuffer = page?.data;
      if (!Buffer.isBuffer(pageBuffer) || pageBuffer.length === 0) continue;

      const text = await extractTextWithGeminiVision({
        buffer: pageBuffer,
        mimeType: 'image/png',
      });

      const cleaned = normalizeTextBlock(text);
      if (cleaned) ocrChunks.push(cleaned);
    }

    return ocrChunks.join('\n\n');
  } catch {
    return '';
  }
}

export async function extractTextFromPDF(buffer) {
  configurePdfWorker();
  const parser = new PDFParse({ data: buffer });
  try {
    const data = await parser.getText();
    const cleaned = normalizeTextBlock(data?.text || '');

    const looksLikePageMarkerOnly = /^[-\s]*\d+\s+of\s+\d+[-\s]*$/i.test(cleaned);
    if (cleaned.length < 40 || looksLikePageMarkerOnly) {
      // Primary OCR fallback for scanned PDFs: render first pages to PNG then OCR.
      const screenshotOcr = normalizeTextBlock(await ocrPdfScreenshots(parser));
      if (screenshotOcr.length >= 20) return screenshotOcr;

      // Secondary fallback: try direct document OCR if provider supports PDF mime.
      const directOcr = normalizeTextBlock(
        await extractTextWithGeminiVision({
          buffer,
          mimeType: 'application/pdf',
        })
      );
      if (directOcr.length >= 20) return directOcr;

      throw new Error(
        'This PDF appears scanned/image-based and OCR could not extract enough text. Try a clearer scan, or export each page as PNG/JPG and upload image.'
      );
    }

    return cleaned;
  } catch (error) {
    const message = String(error?.message || '');
    if (/worker|pdf\.worker|fake worker/i.test(message)) {
      throw new Error(
        'PDF parsing is unavailable in current dev environment. Please upload TXT resume as alternative.'
      );
    }
    if (/scanned|image-based|no selectable text/i.test(message)) {
      throw error;
    }
    throw error;
  } finally {
    await parser.destroy();
  }
}

export async function extractTextFromFile(file) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileType = String(file.type || '').toLowerCase();

  if (fileType === 'application/pdf') {
    return await extractTextFromPDF(buffer);
  } else {
    throw new Error('Only PDF resumes are supported right now. Please upload a PDF file.');
  }
}
