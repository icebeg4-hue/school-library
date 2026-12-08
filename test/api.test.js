const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const Database = require("better-sqlite3");

const root = path.join(__dirname, "..");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "school-library-test-"));
const dataDir = path.join(tempDir, "data");
const uploadDir = path.join(tempDir, "uploads");
const pdfTextDir = path.join(tempDir, "private", "pdf-text");
const legacyBookId = "legacy-book-id";
const legacyOrderId = "legacy-order-id";
let server;
let baseUrl;
let port;
let startupOutput = "";

async function availablePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => listener.once("error", reject).listen(0, "127.0.0.1", resolve));
  const address = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return address.port;
}
async function startServer() {
  server = spawn(process.execPath, ["server.js"], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(port),
      ADMIN_USER: "test-admin",
      ADMIN_PASS: "ApiTestPassword#123",
      BLOB_READ_WRITE_TOKEN: "test-blob-read-write-token",
      DATA_DIR: dataDir,
      UPLOAD_DIR: uploadDir,
      PDF_TEXT_DIR: pdfTextDir,
      CORS_ORIGINS: "https://localhost",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const stream of [server.stdout, server.stderr]) {
    stream.on("data", (chunk) => {
      startupOutput = `${startupOutput}${chunk}`.slice(-4000);
    });
  }
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Test server exited with ${server.exitCode}: ${startupOutput.trim()}`);
    try {
      const response = await fetch(`${baseUrl}/api/app/availability`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Test server did not start within 30 seconds: ${startupOutput.trim()}`);
}
async function stopServer() {
  if (!server || server.exitCode !== null) return;
  const exited = once(server, "exit");
  server.kill();
  await exited;
}
async function request(pathname, { cookie, method = "GET", json, body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    body: json === undefined ? body : JSON.stringify(json),
    headers: {
      ...(json === undefined ? {} : { "Content-Type": "application/json" }),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  return { response, data, setCookie: response.headers.get("set-cookie") || "" };
}
function cookieFrom(result) {
  assert.match(result.setCookie, /HttpOnly/i);
  return result.setCookie.split(";")[0];
}

port = 30000 + (process.pid % 20000);
baseUrl = `http://127.0.0.1:${port}`;
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(pdfTextDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "db.json"), JSON.stringify({
  books: [{ id: legacyBookId, title: "Migrated Story", author: "Legacy Author", copies: 2, coverUrl: null, audioUrl: null, added: 1700000000000 }],
  orders: [{ id: legacyOrderId, bookId: legacyBookId, title: "Migrated Story", name: "Old Reader", phone: "+998901234567", days: 5, at: 1700000000000 }],
}));

require("node:test").before(async () => {
  port = await availablePort();
  baseUrl = `http://127.0.0.1:${port}`;
  await startServer();
});
require("node:test").after(async () => {
  await stopServer();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

require("node:test").test("migrates the JSON library and secures student/admin order flows", async () => {
  let result = await request("/");
  assert.equal(result.response.status, 200);
  const shell = await request("/manifest.webmanifest");
  assert.equal(shell.response.status, 200);
  const blobUploader = await request("/blob-upload.js");
  assert.equal(blobUploader.response.status, 200);
  const paged = await request("/api/books?limit=1&offset=0");
  assert.equal(paged.response.status, 200);
  assert.equal(paged.data.total, 1);
  assert.equal(paged.data.items[0].id, legacyBookId);
  assert.equal(paged.data.items[0].available, 1, "migration subtracts an existing active loan");
  assert.equal(Object.hasOwn(paged.data.items[0], "pdfUrl"), false, "public catalog responses do not expose private PDF URLs");

  const preflight = await request("/api/auth/login", { method: "OPTIONS", headers: { Origin: "https://localhost", "Access-Control-Request-Method": "POST" } });
  assert.equal(preflight.response.headers.get("access-control-allow-origin"), "https://localhost");
  const rejectedOrigin = await request("/api/auth/register", {
    method: "POST",
    json: { name: "Blocked", phone: "+998900000000", password: "student-password" },
    headers: { Origin: "https://untrusted.invalid" },
  });
  assert.equal(rejectedOrigin.response.status, 403);

  const guestOrder = await request("/api/orders", { method: "POST", json: { bookId: legacyBookId, days: 4 } });
  assert.equal(guestOrder.response.status, 401);
  const registered = await request("/api/auth/register", {
    method: "POST",
    json: { name: "Test Student", phone: "+998901110001", grade: "7-A", password: "student-password" },
  });
  assert.equal(registered.response.status, 201);
  const studentCookie = cookieFrom(registered);
  assert.equal(registered.data.user.role, "student");

  const adminLogin = await request("/api/admin/login", {
    method: "POST",
    json: { username: "test-admin", password: "ApiTestPassword#123" },
  });
  assert.equal(adminLogin.response.status, 200);
  const adminCookie = cookieFrom(adminLogin);
  assert.equal(adminLogin.data.user.role, "admin");
  const reserved = await request("/api/reservations", {
    method: "POST",
    cookie: studentCookie,
    json: { bookId: legacyBookId, days: 5 },
  });
  assert.equal(reserved.response.status, 201);
  assert.equal(reserved.data.reservation.status, "reserved");
  const reservedId = reserved.data.reservation.id;
  const pickedUp = await request(`/api/reservations/${reservedId}/status`, {
    method: "PATCH",
    cookie: adminCookie,
    json: { status: "taken" },
  });
  assert.equal(pickedUp.response.status, 200);
  assert.equal(pickedUp.data.status, "taken");
  const reservationReturned = await request(`/api/reservations/${reservedId}/status`, {
    method: "PATCH",
    cookie: adminCookie,
    json: { status: "returned" },
  });
  assert.equal(reservationReturned.response.status, 200);
  assert.equal(reservationReturned.data.status, "returned");
  const cancelledReservation = await request("/api/reservations", {
    method: "POST",
    cookie: studentCookie,
    json: { bookId: legacyBookId, days: 5 },
  });
  assert.equal(cancelledReservation.response.status, 201);
  const cancelled = await request(`/api/reservations/${cancelledReservation.data.reservation.id}/status`, {
    method: "PATCH",
    cookie: adminCookie,
    json: { status: "cancelled" },
  });
  assert.equal(cancelled.data.status, "cancelled");
  const activeReservation = await request("/api/reservations", {
    method: "POST",
    cookie: studentCookie,
    json: { bookId: legacyBookId, days: 5 },
  });
  assert.equal(activeReservation.response.status, 201);
  const staleReturn = await request(`/api/reservations/${cancelledReservation.data.reservation.id}/status`, {
    method: "PATCH",
    cookie: adminCookie,
    json: { status: "returned" },
  });
  assert.equal(staleReturn.data.status, "cancelled");
  assert.equal((await request("/api/books")).data.find((book) => book.id === legacyBookId).available, 0);
  await request(`/api/reservations/${activeReservation.data.reservation.id}/status`, {
    method: "PATCH",
    cookie: adminCookie,
    json: { status: "cancelled" },
  });

  const marathonDb = new Database(path.join(dataDir, "library.sqlite"));
  marathonDb.prepare("UPDATE books SET marathon=1 WHERE id=?").run(legacyBookId);
  const insertMarathonBook = marathonDb.prepare(`
    INSERT OR IGNORE INTO books (id, title, author, category, copies, available, cover_url, audio_url, description, marathon, reading_days, added)
    VALUES (?, ?, 'Test', 'Stories', 2, 2, NULL, NULL, '', 1, 30, ?)
  `);
  const marathonBookIds = [legacyBookId];
  for (let index = 2; index <= 5; index += 1) {
    const id = `marathon-book-${index}`;
    insertMarathonBook.run(id, `Marathon Book ${index}`, Date.now());
    marathonBookIds.push(id);
  }
  marathonDb.close();
  const savedMarathon = await request("/api/admin/marathon", {
    method: "PUT",
    cookie: adminCookie,
    json: {
      title: "10 kunlik kitob o‘qish",
      description: "Five book marathon",
      prizeText: "Gift from school",
      durationDays: 10,
      bookIds: marathonBookIds,
    },
  });
  assert.equal(savedMarathon.response.status, 200);
  const startedMarathon = await request("/api/admin/marathon/start", { method: "POST", cookie: adminCookie });
  assert.equal(startedMarathon.response.status, 200);
  assert.equal(startedMarathon.data.status, "running");
  const joinedMarathon = await request("/api/marathon/join", { method: "POST", cookie: studentCookie });
  assert.equal(joinedMarathon.response.status, 200);
  assert.equal(joinedMarathon.data.participant, true);
  const marathonRanking = await request("/api/ranking/marathon");
  assert.equal(marathonRanking.response.status, 200);
  assert.ok(!JSON.stringify(marathonRanking.data).includes("+998"));
  const overallRanking = await request("/api/ranking/overall?period=all");
  assert.equal(overallRanking.response.status, 200);
  assert.equal((await request("/api/blob-upload-token", {
    method: "POST", cookie: studentCookie, json: { type: "cover" },
  })).response.status, 401);
  const blobToken = await request("/api/blob-upload-token", {
    method: "POST", cookie: adminCookie, json: { type: "cover" },
  });
  assert.equal(blobToken.response.status, 200);
  const tokenPayload = JSON.parse(Buffer.from(blobToken.data.token.split(".")[0], "base64url").toString("utf8"));
  assert.equal(tokenPayload.type, "cover");
  assert.ok(tokenPayload.expiresAt > Date.now());
  assert.equal((await request("/api/blob-upload-token", {
    method: "POST", cookie: adminCookie, json: { type: "document" },
  })).response.status, 400);
  assert.equal((await request("/api/blob-upload-token", {
    method: "POST", cookie: adminCookie, json: { type: "pdf" },
  })).response.status, 503);
  assert.equal((await request("/api/admin/stats", { cookie: studentCookie })).response.status, 401);

  const quizQuestions = Array.from({ length: 30 }, (_, index) => ({
    question: `Quiz question ${index + 1}?`,
    options: ["Correct", "Wrong 1", "Wrong 2", "Wrong 3"],
    correct: 0,
  }));
  const savedQuiz = await request(`/api/admin/books/${legacyBookId}/quiz`, {
    method: "PUT",
    cookie: adminCookie,
    json: { passMark: 70, timeLimit: 10, maxAttempts: 3, questions: quizQuestions },
  });
  assert.equal(savedQuiz.response.status, 200);
  const studentQuiz = await request(`/api/books/${legacyBookId}/quiz`, { cookie: studentCookie });
  assert.equal(studentQuiz.response.status, 200);
  assert.equal(studentQuiz.data.questions.length, 30);
  const submittedQuiz = await request(`/api/books/${legacyBookId}/quiz/submit`, {
    method: "POST",
    cookie: studentCookie,
    json: { answers: studentQuiz.data.questions.map((item) => ({ id: item.id, option: 0 })) },
  });
  assert.equal(submittedQuiz.response.status, 200);
  assert.equal(submittedQuiz.data.passed, true);

  const readerDb = new Database(path.join(dataDir, "library.sqlite"));
  const readerTextFile = path.join(pdfTextDir, `${legacyBookId}.json`);
  fs.writeFileSync(readerTextFile, JSON.stringify({ pages: ["Private reader text"] }));
  readerDb.prepare("UPDATE books SET pdf_url=?, text_url=?, page_count=? WHERE id=?")
    .run("/private/pdf.pdf", readerTextFile, 1, legacyBookId);
  readerDb.close();
  const publicBooks = await request("/api/books");
  assert.equal(Object.hasOwn(publicBooks.data.find((book) => book.id === legacyBookId), "pdfUrl"), false);
  assert.equal(Object.hasOwn(publicBooks.data.find((book) => book.id === legacyBookId), "textUrl"), false);
  const noReadingWindow = await request(`/api/read/${legacyBookId}/token`, { cookie: studentCookie });
  assert.equal(noReadingWindow.response.status, 403);
  const protectedPageWithoutWindow = await request(`/api/read/${legacyBookId}/page/1?token=invalid`, { cookie: studentCookie });
  assert.equal(protectedPageWithoutWindow.response.status, 403);
  const protectedTextWithoutWindow = await request(`/api/read/${legacyBookId}/text?token=invalid`, { cookie: studentCookie });
  assert.equal(protectedTextWithoutWindow.response.status, 403);
  const readingSession = await request(`/api/read/${legacyBookId}/start`, { method: "POST", cookie: studentCookie });
  assert.equal(readingSession.response.status, 200);
  assert.equal(readingSession.data.textAvailable, true);
  const protectedText = await request(
    `/api/read/${legacyBookId}/text?token=${encodeURIComponent(readingSession.data.token)}`,
    { cookie: studentCookie },
  );
  assert.equal(protectedText.response.status, 200);
  assert.deepEqual(protectedText.data.pages, ["Private reader text"]);
  const wrongReaderToken = await request(`/api/read/${legacyBookId}/text?token=invalid`, { cookie: studentCookie });
  assert.equal(wrongReaderToken.response.status, 403);

  const newBook = new FormData();
  newBook.append("title", "One Copy Book");
  newBook.append("author", "Test Writer");
  newBook.append("category", "Stories");
  newBook.append("copies", "1");
  const created = await request("/api/books", { method: "POST", cookie: adminCookie, body: newBook });
  assert.equal(created.response.status, 201);
  assert.equal(created.data.available, 1);

  const createdWithoutMedia = await request("/api/books", {
    method: "POST",
    cookie: adminCookie,
    json: { title: "JSON Book", author: "Test Writer", category: "Stories", copies: 2, readingDays: 30 },
  });
  assert.equal(createdWithoutMedia.response.status, 201);
  assert.equal(createdWithoutMedia.data.title, "JSON Book");
  assert.equal(createdWithoutMedia.data.available, 2);
  const errorDb = new Database(path.join(dataDir, "library.sqlite"));
  errorDb.exec("CREATE TRIGGER fail_book_insert BEFORE INSERT ON books BEGIN SELECT RAISE(ABORT, 'internal test error'); END");
  errorDb.close();
  const internalError = await request("/api/books", {
    method: "POST",
    cookie: adminCookie,
    json: { title: "Broken Book", author: "Test Writer", category: "Stories", copies: 1 },
  });
  assert.equal(internalError.response.status, 500);
  assert.equal(internalError.data.error, "Internal server error");
  const cleanupDb = new Database(path.join(dataDir, "library.sqlite"));
  cleanupDb.exec("DROP TRIGGER fail_book_insert");
  cleanupDb.close();

  const order = await request("/api/orders", {
    method: "POST",
    cookie: studentCookie,
    json: { bookId: created.data.id, days: 3 },
  });
  assert.equal(order.response.status, 201);
  assert.equal(order.data.order.name, "Test Student");
  assert.equal((await request("/api/books")).data.find((book) => book.id === created.data.id).available, 0);
  const outOfStock = await request("/api/orders", {
    method: "POST",
    cookie: studentCookie,
    json: { bookId: created.data.id, days: 3 },
  });
  assert.equal(outOfStock.response.status, 409);

  const anotherStudent = await request("/api/auth/register", {
    method: "POST",
    json: { name: "Another Reader", phone: "+998901110002", password: "another-password" },
  });
  const otherCookie = cookieFrom(anotherStudent);
  assert.equal((await request("/api/orders/mine", { cookie: otherCookie })).data.length, 0);
  assert.equal((await request("/api/orders/mine", { cookie: studentCookie })).data.length, 1);
  assert.equal((await request("/api/orders", { cookie: studentCookie })).response.status, 401);

  const taken = await request(`/api/orders/${order.data.order.id}/status`, {
    method: "PATCH", cookie: adminCookie, json: { status: "taken" },
  });
  assert.equal(taken.data.order.status, "taken");
  const returned = await request(`/api/orders/${order.data.order.id}/status`, {
    method: "PATCH", cookie: adminCookie, json: { status: "returned" },
  });
  assert.equal(returned.data.order.status, "returned");
  assert.equal((await request("/api/books")).data.find((book) => book.id === created.data.id).available, 1);
  assert.equal((await request("/api/admin/students", { cookie: adminCookie })).data.length, 2);
  assert.equal((await request("/api/admin/stats", { cookie: adminCookie })).data.totalBooks, 7);

  const database = new Database(path.join(dataDir, "library.sqlite"), { readonly: true });
  const passwordHash = database.prepare("SELECT password_hash FROM users WHERE phone = ?").get("+998901110001").password_hash;
  assert.notEqual(passwordHash, "student-password");
  assert.equal(database.prepare("SELECT COUNT(*) AS count FROM schema_migrations WHERE name = ?").get("legacy-json-v1").count, 1);
  database.close();

  const logout = await request("/api/auth/logout", { method: "POST", cookie: studentCookie });
  assert.equal(logout.response.status, 200);
  assert.equal((await request("/api/auth/me", { cookie: studentCookie })).data.user, null);
});
