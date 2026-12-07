const PDF_PAGE_CONCURRENCY = 2;

async function processPdfPages(document, writePage, pageNumbers = null) {
  const pages = pageNumbers || Array.from({ length: document.length }, (_, index) => index + 1);
  let nextPage = 0;
  let failed = false;
  let failure;

  async function processNextPages() {
    while (!failed) {
      const pageNumber = pages[nextPage];
      nextPage += 1;
      if (pageNumber === undefined) return;
      try {
        const image = await document.getPage(pageNumber);
        await writePage(pageNumber, image);
      } catch (error) {
        if (!failed) {
          failed = true;
          failure = error;
        }
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(PDF_PAGE_CONCURRENCY, pages.length) }, processNextPages),
  );
  if (failed) throw failure;
  return pages.length;
}

module.exports = processPdfPages;
