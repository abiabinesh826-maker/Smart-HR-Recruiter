import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

/**
 * Extract plain text from a base64 data URL resume (PDF, DOCX, or TXT).
 */
export async function extractResumeText({ name = '', type = '', data = '' }) {
  const match = typeof data === 'string'
    ? data.match(/^data:([^;]+);base64,([A-Za-z0-9+/]+=*)$/)
    : null;

  if (!match) {
    throw new Error('Invalid resume file format.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_RESUME_BYTES) {
    throw new Error('Resume files must be smaller than 5 MB.');
  }

  const lowerName = String(name).toLowerCase();
  const mime = String(type || match[1] || '').toLowerCase();
  let text = '';

  try {
    if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) {
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        text = result?.text || '';
      } finally {
        if (typeof parser.destroy === 'function') {
          await parser.destroy().catch(() => {});
        }
      }
    } else if (
      mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      lowerName.endsWith('.docx')
    ) {
      const result = await mammoth.extractRawText({ buffer });
      text = result?.value || '';
    } else if (mime === 'text/plain' || lowerName.endsWith('.txt')) {
      text = buffer.toString('utf8');
    } else {
      throw new Error('Unsupported resume format. Please upload a PDF, DOCX, or TXT file.');
    }
  } catch (err) {
    if (err.message && err.message.startsWith('Unsupported resume format')) {
      throw err;
    }
    throw new Error('Could not extract text from this resume file.');
  }

  const cleaned = text.trim();
  if (!cleaned) {
    throw new Error('No readable text was found in this resume file.');
  }
  return cleaned;
}
