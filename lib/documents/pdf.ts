import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

export function pdfSafe(text: string) {
  return text
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[°º]/g, "o")
    .replace(/\u00a0/g, " ");
}

export async function createPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  return { doc, font, bold };
}

export function addPage(doc: PDFDocument) {
  return doc.addPage([595, 842]);
}

export function writeLines(
  doc: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size = 11,
  maxWidth = 500,
) {
  let cursor = y;
  let current = page;
  const paragraphs = pdfSafe(text).split("\n");
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    const flush = (value: string) => {
      if (cursor < 56) {
        current = addPage(doc);
        cursor = 800;
      }
      current.drawText(value, { x, y: cursor, size, font });
      cursor -= size + 4;
    };
    if (!words.length) {
      cursor -= size;
      continue;
    }
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) > maxWidth) {
        flush(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) flush(line);
    cursor -= 4;
  }
  return { page: current, y: cursor };
}
