const assert = require("node:assert/strict");
const { test } = require("node:test");
const extractPdfText = require("../lib/extract-pdf-text");
const { extractPdfTextPages } = extractPdfText;

function makeTextPdf(text) {
  const content = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "ascii");
}

test("extracts text from a real PDF.js document", async () => {
  const result = await extractPdfText(makeTextPdf("Synthetic extraction check"));
  assert.equal(result.pageCount, 1);
  assert.match(result.pages[0], /Synthetic extraction check/);
});

test("extracts a flowing text string for each PDF page", async () => {
  let cleanedPages = 0;
  const document = {
    numPages: 3,
    async getPage(pageNumber) {
      return {
        async getTextContent() {
          if (pageNumber === 2) return { items: [{ str: "Page number 2" }] };
          return {
            items: [
              { str: `Page ${pageNumber}` },
              { str: "contains enough selectable text for the reader", hasEOL: true },
              { type: "beginMarkedContent" },
            ],
          };
        },
        cleanup() { cleanedPages += 1; },
      };
    },
  };
  const result = await extractPdfTextPages(document);
  assert.deepEqual(result, {
    pageCount: 3,
    pages: [
      "Page 1 contains enough selectable text for the reader",
      "",
      "Page 3 contains enough selectable text for the reader",
    ],
  });
  assert.equal(cleanedPages, 3);
});

test("rejects PDFs with invalid page counts before processing pages", async () => {
  await assert.rejects(
    extractPdfTextPages({ numPages: 501, getPage() { throw new Error("should not be called"); } }),
    (error) => error.status === 400 && /1 dan 500 betgacha/.test(error.message),
  );
});
