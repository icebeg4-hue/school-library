const assert = require("node:assert/strict");
const { test } = require("node:test");
const processPdfPages = require("../lib/process-pdf-pages");

test("processes every PDF page with bounded concurrency", async () => {
  let active = 0;
  let maximumActive = 0;
  const writtenPages = [];
  const document = {
    length: 5,
    async getPage(pageNumber) {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active -= 1;
      return Buffer.from(String(pageNumber));
    },
  };

  const pageCount = await processPdfPages(document, async (pageNumber, image) => {
    writtenPages.push([pageNumber, image.toString()]);
  });

  assert.equal(pageCount, 5);
  assert.equal(maximumActive, 2);
  assert.deepEqual(writtenPages.sort((a, b) => a[0] - b[0]), [
    [1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"],
  ]);
});

test("stops scheduling pages and rejects when processing fails", async () => {
  const expectedError = new Error("render failed");
  let startedPages = 0;
  const document = {
    length: 8,
    async getPage(pageNumber) {
      startedPages += 1;
      if (pageNumber === 2) throw expectedError;
      return Buffer.from(String(pageNumber));
    },
  };

  await assert.rejects(
    processPdfPages(document, async () => {}),
    (error) => error === expectedError,
  );
  assert.ok(startedPages < document.length);
});

test("processes only pages that need image fallback", async () => {
  const processed = [];
  const document = {
    length: 5,
    async getPage(pageNumber) { return pageNumber; },
  };
  await processPdfPages(document, async (pageNumber, page) => {
    processed.push([pageNumber, page]);
  }, [2, 5]);
  assert.deepEqual(processed.sort((a, b) => a[0] - b[0]), [[2, 2], [5, 5]]);
});
