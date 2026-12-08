const processPdfPages = require("./process-pdf-pages");

const MAX_PDF_PAGES = 500;
const MIN_PAGE_TEXT_LENGTH = 20;
const PDF_FORMAT_ERRORS = new Set(["FormatError", "InvalidPDFException", "MissingPDFException", "PasswordException"]);

async function extractPdfTextPages(document) {
  const pageCount = Number(document.numPages || document.length);
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > MAX_PDF_PAGES) {
    const error = new Error(`PDF 1 dan ${MAX_PDF_PAGES} betgacha bo‘lishi kerak.`);
    error.status = 400;
    throw error;
  }

  const pages = Array(pageCount).fill("");
  const pageSource = {
    length: pageCount,
    getPage: (pageNumber) => document.getPage(pageNumber),
  };
  await processPdfPages(pageSource, async (pageNumber, page) => {
    try {
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => typeof item.str === "string" ? item.str.trim() : "")
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      pages[pageNumber - 1] = text.length >= MIN_PAGE_TEXT_LENGTH ? text : "";
    } finally {
      page.cleanup?.();
    }
  });
  return { pageCount, pages };
}

async function extractPdfText(buffer) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  let document;
  let loadingTask;
  try {
    loadingTask = getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      isEvalSupported: false,
    });
    document = await loadingTask.promise;
    return await extractPdfTextPages(document);
  } catch (error) {
    if (PDF_FORMAT_ERRORS.has(error.name)) {
      const invalidPdf = new Error("PDF faylini o‘qib bo‘lmadi yoki u parol bilan himoyalangan.");
      invalidPdf.status = 400;
      throw invalidPdf;
    }
    throw error;
  } finally {
    if (loadingTask) await loadingTask.destroy();
  }
}

module.exports = extractPdfText;
module.exports.extractPdfTextPages = extractPdfTextPages;
