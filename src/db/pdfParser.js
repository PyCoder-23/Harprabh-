/**
 * PDF Text Extraction Engine using pdfjs-dist (Mozilla PDF.js)
 * Properly extracts text content from all pages, reconstructing
 * line structure from text item Y-coordinates.
 */
import * as pdfjsLib from 'pdfjs-dist';

// Configure the PDF.js worker - use the bundled worker from the package
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString();

/**
 * Extract all text from a PDF file, preserving line structure.
 * @param {File} file - A File object from a file input
 * @returns {Promise<string>} - The extracted text with line breaks
 */
export async function extractTextFromPDF(file) {
  const arrayBuffer = await file.arrayBuffer();
  
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdf.numPages;
  
  let fullText = '';

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    
    if (!textContent.items || textContent.items.length === 0) {
      continue;
    }

    // Group text items by their Y-coordinate to reconstruct lines
    // Items on the same Y position belong to the same line
    const lineMap = new Map();
    
    for (const item of textContent.items) {
      if (!item.str || item.str.trim() === '') continue;
      
      // Use the transform matrix to get Y position
      // transform[5] is the Y coordinate (PDF coordinates: bottom-up)
      const y = Math.round(item.transform[5]);
      const x = item.transform[4];
      
      if (!lineMap.has(y)) {
        lineMap.set(y, []);
      }
      lineMap.get(y).push({ x, text: item.str });
    }

    // Sort lines by Y-coordinate descending (PDF y-axis is bottom-up)
    const sortedYs = [...lineMap.keys()].sort((a, b) => b - a);

    for (const y of sortedYs) {
      const lineItems = lineMap.get(y);
      // Sort items within a line by X-coordinate (left to right)
      lineItems.sort((a, b) => a.x - b.x);
      
      const lineText = lineItems.map(item => item.text).join(' ').trim();
      if (lineText) {
        fullText += lineText + '\n';
      }
    }

    // Add page separator
    if (pageNum < totalPages) {
      fullText += '\n';
    }
  }

  const cleaned = fullText.trim();

  if (cleaned.length < 10) {
    throw new Error(
      'Could not extract meaningful text from this PDF. ' +
      'The file may be image-scanned (not text-based). ' +
      'Try using the "Paste Raw Text" option instead.'
    );
  }

  return cleaned;
}
