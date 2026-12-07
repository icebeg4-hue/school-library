const PDF_PAGE_CONCURRENCY = 2;

async function processPdfPages(document, writePage) {
  const pageCount = document.length;
  let nextPage = 1;
  let failed = false;
  let failure;

  async function processNextPages() {
    while (!failed) {
      const pageNumber = nextPage;
      nextPage += 1;
      if (pageNumber > pageCount) return;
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
    Array.from({ length: Math.min(PDF_PAGE_CONCURRENCY, pageCount) }, processNextPages),
  );
  if (failed) throw failure;
  return pageCount;
}

module.exports = processPdfPages;
