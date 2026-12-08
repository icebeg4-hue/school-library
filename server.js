require("dotenv").config();

const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { promisify } = require("util");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { del: deleteBlob, get: getBlob, put: putBlob } = require("@vercel/blob");
const { handleUpload } = require("@vercel/blob/client");
const { Readable } = require("stream");
const processPdfPages = require("./lib/process-pdf-pages");
const extractPdfText = require("./lib/extract-pdf-text");
const store = require("./db/store");

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "";
const APP_VERSION = process.env.APP_VERSION || "1.0";
const IS_VERCEL = Boolean(process.env.VERCEL);
const USE_BLOB_STORAGE = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const PRIVATE_BLOB_TOKEN = process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
const PRIVATE_BLOB_STORE_ID = process.env.PRIVATE_BLOB_STORE_ID;
const USE_PRIVATE_PDF_STORAGE = Boolean(PRIVATE_BLOB_TOKEN && PRIVATE_BLOB_STORE_ID);
const UPLOAD_DIR = process.env.UPLOAD_DIR || (IS_VERCEL ? "/tmp/uploads" : path.join(__dirname, "uploads"));
const PDF_DIR = process.env.PDF_DIR || (IS_VERCEL ? "/tmp/private/pdfs" : path.join(__dirname, "private", "pdfs"));
const PDF_PAGE_DIR = process.env.PDF_PAGE_DIR || (IS_VERCEL ? "/tmp/private/pdf-pages" : path.join(__dirname, "private", "pdf-pages"));
const PDF_TEXT_DIR = process.env.PDF_TEXT_DIR || (IS_VERCEL ? "/tmp/private/pdf-text" : path.join(__dirname, "private", "pdf-text"));
const MAX_PDF_SIZE = 100 * 1024 * 1024;
const SCRYPT = promisify(crypto.scrypt);
const SHORT_SESSION_TTL = 8 * 60 * 60 * 1000;
const LONG_SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const COOKIE_NAME = "school_session";
const isProduction = process.env.NODE_ENV === "production";
const RESERVATION_HOLD_DAYS = Math.max(1, Math.min(30, Number(process.env.RESERVATION_HOLD_DAYS) || 3));

if (ADMIN_PASS.length < 12 && !IS_VERCEL) {
  console.error("Set ADMIN_PASS to a strong password of at least 12 characters before starting the server.");
  process.exit(1);
}

if (!IS_VERCEL) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(PDF_DIR, { recursive: true });
  fs.mkdirSync(PDF_PAGE_DIR, { recursive: true });
  fs.mkdirSync(PDF_TEXT_DIR, { recursive: true });
}
const uid = () => crypto.randomBytes(12).toString("hex");
const hashSessionToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const allowedOrigins = new Set([
  "http://localhost", "http://localhost:3000", "https://localhost", "capacitor://localhost",
  ...(process.env.CORS_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean),
]);
const mediaTypes = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
  "audio/mpeg": ".mp3", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a", "audio/wav": ".wav",
  "audio/x-wav": ".wav", "audio/ogg": ".ogg", "audio/webm": ".webm",
  "application/pdf": ".pdf",
};
function uploadedFileExtension(file) {
  if (mediaTypes[file.mimetype]) return mediaTypes[file.mimetype];
  // Some browsers send a PDF without the application/pdf type; trust the file name then.
  if (file.fieldname === "pdf" && /\.pdf$/i.test(file.originalname || "")) return ".pdf";
  return "";
}
const upload = multer({
  storage: IS_VERCEL ? multer.memoryStorage() : multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, callback) => callback(null, `${uid()}${uploadedFileExtension(file)}`),
  }),
  limits: { fileSize: MAX_PDF_SIZE, files: 3, fields: 12, fieldSize: 2048 },
  fileFilter: (req, file, callback) => {
    const extension = uploadedFileExtension(file);
    const validField = file.fieldname === "cover"
      ? file.mimetype.startsWith("image/")
      : file.fieldname === "audio"
        ? file.mimetype.startsWith("audio/")
        : file.fieldname === "pdf" && extension === ".pdf";
    if (!extension || !validField) return callback(new Error("Unsupported file type"));
    callback(null, true);
  },
});

function phoneIsValid(phone) {
  return typeof phone === "string" && /^\+998\d{9}$/.test(phone);
}
function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, maxLength) : "";
}
function hashAdminValue(value) {
  return crypto.createHash("sha256").update(String(value)).digest();
}
function safeEqual(a, b) {
  return crypto.timingSafeEqual(hashAdminValue(a), hashAdminValue(b));
}
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = await SCRYPT(password, salt, 64);
  return `${salt.toString("hex")}:${derived.toString("hex")}`;
}
async function verifyPassword(password, stored) {
  const [saltHex, hashHex] = String(stored || "").split(":");
  if (!/^[\da-f]{32}$/i.test(saltHex || "") || !/^[\da-f]{128}$/i.test(hashHex || "")) return false;
  const actual = await SCRYPT(password, Buffer.from(saltHex, "hex"), 64);
  return crypto.timingSafeEqual(actual, Buffer.from(hashHex, "hex"));
}
function readCookie(req, name) {
  for (const cookie of String(req.headers.cookie || "").split(";")) {
    const [key, ...value] = cookie.trim().split("=");
    if (key === name) return value.join("=");
  }
  return "";
}
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
function cookieSameSite(req) {
  const origin = req.get("origin");
  if (!origin || !allowedOrigins.has(origin)) return "Strict";
  try { return new URL(origin).hostname === req.hostname ? "Strict" : "None"; }
  catch { return "Strict"; }
}
function cookieSecure(req) {
  const origin = req.get("origin");
  if (!origin || !allowedOrigins.has(origin)) return isProduction || req.secure;
  try { return isProduction || req.secure || new URL(origin).hostname !== req.hostname; }
  catch { return isProduction || req.secure; }
}
function setSessionCookie(req, res, token, maxAge) {
  const secure = cookieSecure(req);
  const sameSite = cookieSameSite(req);
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${Math.floor(maxAge / 1000)}${secure ? "; Secure" : ""}`);
}
function clearSessionCookie(req, res) {
  const secure = cookieSecure(req);
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=${cookieSameSite(req)}; Max-Age=0${secure ? "; Secure" : ""}`);
}
const attachSession = asyncRoute(async (req, res, next) => {
  const token = readCookie(req, COOKIE_NAME);
  const tokenHash = token ? hashSessionToken(token) : "";
  const session = tokenHash ? await store.getSession(tokenHash) : null;
  if (!session) return next();
  if (session.expires_at <= Date.now()) {
    await store.deleteSession(tokenHash);
    clearSessionCookie(req, res);
    return next();
  }
  if (session.role === "admin") {
    req.user = { role: "admin", name: "Librarian" };
  } else {
    const user = await store.userById(session.user_id);
    if (!user) {
      await store.deleteSession(tokenHash);
      clearSessionCookie(req, res);
      return next();
    }
    req.user = { id: user.id, role: "student", name: user.name, phone: user.phone, grade: user.grade };
  }
  req.sessionToken = tokenHash;
  next();
});
async function createSession(req, res, user, staySignedIn) {
  const token = crypto.randomBytes(32).toString("hex");
  const ttl = staySignedIn ? LONG_SESSION_TTL : SHORT_SESSION_TTL;
  await store.saveSession(hashSessionToken(token), { userId: user.id, role: user.role, expiresAt: Date.now() + ttl });
  await store.removeExpiredSessions();
  setSessionCookie(req, res, token, ttl);
}
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  next();
}
function requireStudent(req, res, next) {
  if (!req.user || req.user.role !== "student") return res.status(401).json({ error: "Student account required" });
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") return res.status(401).json({ error: "Administrator access required" });
  next();
}
function sameOrigin(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return next();
  try {
    if (new URL(origin).host === req.get("host") || allowedOrigins.has(origin)) return next();
  } catch {
    return res.status(403).json({ error: "Request origin is not allowed" });
  }
  return res.status(403).json({ error: "Request origin is not allowed" });
}
function limiter(max, windowMs) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many requests, try again later" },
  });
}
async function removeFile(url) {
  if (!url) return;
  if (url.startsWith("https://")) {
    if (isPrivateBlobUrl(url) && USE_PRIVATE_PDF_STORAGE) {
      await deleteBlob(url, { token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID });
    } else if (USE_BLOB_STORAGE) await deleteBlob(url);
    return;
  }
  const file = path.join(UPLOAD_DIR, path.basename(url));
  try { fs.unlinkSync(file); } catch (error) { if (error.code !== "ENOENT") throw error; }
}
async function removeUploadedFiles(files) {
  if (!files) return;
  for (const entries of Object.values(files)) for (const file of entries) {
    if (file.blobUrl) await removeFile(file.blobUrl);
    else if (file.path) {
      try { fs.unlinkSync(file.path); } catch (error) { if (error.code !== "ENOENT") throw error; }
    }
  }
}
async function storeUploadedFile(file, type) {
  if (!file) return null;
  if (IS_VERCEL) {
    if (!USE_BLOB_STORAGE) {
      const error = new Error("Vercel Blob is not connected to this deployment");
      error.status = 503;
      throw error;
    }
    const result = await putBlob(
      `books/${type}/${uid()}${mediaTypes[file.mimetype]}`,
      file.buffer,
      { access: "public", contentType: file.mimetype, addRandomSuffix: false },
    );
    file.blobUrl = result.url;
    return result.url;
  }
  return `/uploads/${file.filename}`;
}
async function storePrivatePdf(file, bookId) {
  if (!file) return null;
  let pdfUrl;
  let pdfBuffer;
  let localPdfPath;
  let textUrl = null;
  const uploadedPages = [];
  if (IS_VERCEL) {
    if (!USE_PRIVATE_PDF_STORAGE) {
      const error = new Error("Private PDF Blob ulanmagan. Vercel’da PDF uchun alohida Private Blob ulash kerak.");
      error.status = 503;
      throw error;
    }
    pdfUrl = typeof file === "string" ? file : null;
    if (!pdfUrl || !isPrivateBlobUrl(pdfUrl)) {
      const error = new Error("PDF Private Blob manzili noto‘g‘ri");
      error.status = 400;
      throw error;
    }
    const source = await getBlob(pdfUrl, { access: "private", token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID });
    if (!source || source.statusCode !== 200) {
      const error = new Error("Yuklangan PDF topilmadi");
      error.status = 400;
      throw error;
    }
    pdfBuffer = Buffer.from(await new Response(source.stream).arrayBuffer());
  } else {
    pdfBuffer = fs.readFileSync(file.path);
    try { fs.rmSync(file.path, { force: true }); } catch {}
    const version = crypto.createHash("sha256").update(pdfBuffer).digest("hex").slice(0, 16);
    localPdfPath = path.join(PDF_DIR, `${bookId}-${version}.pdf`);
    fs.writeFileSync(localPdfPath, pdfBuffer);
    pdfUrl = localPdfPath;
  }

  try {
    const extracted = await extractPdfText(pdfBuffer);
    const { pageCount, pages } = extracted;
    const pagesWithoutText = pages
      .map((text, index) => text ? null : index + 1)
      .filter((pageNumber) => pageNumber !== null);
    if (pages.some(Boolean)) {
      const textContent = JSON.stringify({ pages });
      if (IS_VERCEL) {
        const version = crypto.createHash("sha256").update(String(pdfUrl)).digest("hex").slice(0, 16);
        const textBlob = await putBlob(`books/pdf-text/${bookId}/${version}.json`, textContent, {
          access: "private", token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID,
          contentType: "application/json; charset=utf-8", allowOverwrite: true,
        });
        textUrl = textBlob.url;
      } else {
        textUrl = localPdfTextPath(bookId, pdfUrl);
        fs.mkdirSync(path.dirname(textUrl), { recursive: true });
        fs.writeFileSync(textUrl, textContent, "utf8");
      }
    }

    if (pagesWithoutText.length) {
      const { pdf } = await import("pdf-to-img");
      const document = await pdf(IS_VERCEL ? pdfBuffer : localPdfPath, { format: "jpg", scale: 1.25 });
      try {
        if (document.length !== pageCount) throw new Error("PDF sahifalari soni mos kelmadi");
        await processPdfPages(document, async (pageNumber, image) => {
          if (IS_VERCEL) {
            const pagePath = privatePdfPagePath(bookId, pageNumber, pdfUrl);
            await putBlob(pagePath, image, {
              access: "private", token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID,
              contentType: "image/jpeg", allowOverwrite: true,
            });
            uploadedPages.push(pagePath);
          } else {
            const pageDir = localPdfPageDir(bookId, pdfUrl);
            fs.mkdirSync(pageDir, { recursive: true });
            fs.writeFileSync(path.join(pageDir, `${pageNumber}.jpg`), image);
          }
        }, pagesWithoutText);
      } finally {
        await document.destroy();
      }
    }
    return { pdfUrl, pageCount, textUrl };
  } catch (error) {
    if (IS_VERCEL) {
      for (const pagePath of uploadedPages) {
        try { await deleteBlob(pagePath, { token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID }); } catch {}
      }
      if (textUrl) {
        try { await removeFile(textUrl); } catch {}
      }
      try { await removeFile(pdfUrl); } catch {}
    } else {
      fs.rmSync(localPdfPath, { force: true });
      fs.rmSync(localPdfPageDir(bookId, pdfUrl), { recursive: true, force: true });
      if (textUrl) fs.rmSync(textUrl, { force: true });
    }
    throw error;
  }
}
function privatePdfPagePath(bookId, pageNumber, pdfUrl) {
  const version = privatePdfVersion(pdfUrl);
  return `books/pdf-pages/${bookId}/${version}/${pageNumber}.jpg`;
}
function privatePdfVersion(pdfUrl) {
  return crypto.createHash("sha256").update(String(pdfUrl)).digest("hex").slice(0, 16);
}
function localPdfPageDir(bookId, pdfUrl) {
  return path.join(PDF_PAGE_DIR, bookId, privatePdfVersion(pdfUrl));
}
function localPdfTextPath(bookId, pdfUrl) {
  return path.join(PDF_TEXT_DIR, bookId, `${privatePdfVersion(pdfUrl)}.json`);
}
async function removePrivatePdf(book) {
  if (!book?.pdfUrl) return;
  if (IS_VERCEL && USE_PRIVATE_PDF_STORAGE) {
    try { await removeFile(book.pdfUrl); } catch {}
    if (book.textUrl) {
      try { await removeFile(book.textUrl); } catch {}
    }
    for (let page = 1; page <= (book.pageCount || 0); page += 1) {
      try { await deleteBlob(privatePdfPagePath(book.id, page, book.pdfUrl), { token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID }); } catch {}
    }
    return;
  }
  try { fs.rmSync(book.pdfUrl, { force: true }); } catch {}
  try { fs.rmSync(localPdfPageDir(book.id, book.pdfUrl), { recursive: true, force: true }); } catch {}
  for (let page = 1; page <= (book.pageCount || 0); page += 1) {
    try { fs.rmSync(path.join(PDF_PAGE_DIR, book.id, `${page}.jpg`), { force: true }); } catch {}
  }
  if (book.textUrl) {
    try { fs.rmSync(book.textUrl, { force: true }); } catch {}
  }
}
function isPublicBlobUrl(value) {
  try { return new URL(value).hostname.endsWith(".public.blob.vercel-storage.com"); }
  catch { return false; }
}
function isPrivateBlobUrl(value) {
  try { return new URL(value).hostname.endsWith(".private.blob.vercel-storage.com"); }
  catch { return false; }
}
function createBlobUploadToken(type) {
  const secret = type === "pdf" ? PRIVATE_BLOB_TOKEN : process.env.BLOB_READ_WRITE_TOKEN;
  if (!secret) throw Object.assign(new Error("Kerakli Blob ulanishi topilmadi"), { status: 503 });
  const payload = Buffer.from(JSON.stringify({ type, expiresAt: Date.now() + 60_000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}
function readBlobUploadToken(token) {
  if (typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  let tokenData;
  try { tokenData = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")); } catch { return null; }
  const secret = tokenData.type === "pdf" ? PRIVATE_BLOB_TOKEN : process.env.BLOB_READ_WRITE_TOKEN;
  if (!secret || (tokenData.type === "pdf" ? !USE_PRIVATE_PDF_STORAGE : !USE_BLOB_STORAGE)) return null;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest();
  let actual;
  try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    return tokenData.expiresAt > Date.now() && ["cover", "audio", "pdf"].includes(tokenData.type) ? tokenData : null;
  } catch { return null; }
}
function createReaderToken(userId, bookId) {
  const payload = Buffer.from(JSON.stringify({ userId, bookId, expiresAt: Date.now() + 15 * 60 * 1000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", process.env.ADMIN_PASS || "reader-token-dev-key").update(payload).digest("base64url");
  return `${payload}.${signature}`;
}
function readReaderToken(token) {
  if (typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", process.env.ADMIN_PASS || "reader-token-dev-key").update(payload).digest();
  let actual;
  try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.expiresAt > Date.now() ? data : null;
  } catch { return null; }
}
function parseCopies(value, fallback = 1) {
  const copies = value === undefined || value === "" ? fallback : Number(value);
  return Number.isInteger(copies) && copies >= 0 && copies <= 10000 ? copies : null;
}
function parseReadingDays(value, fallback = 30) {
  const days = value === undefined || value === "" ? fallback : Number(value);
  return Number.isInteger(days) && days >= 1 && days <= 365 ? days : null;
}
function parseMarathon(value) {
  return value === true || value === "true" || value === "1" || value === "on";
}
function parsePage(req) {
  const limit = Number(req.query.limit);
  const offset = Number(req.query.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50 || !Number.isInteger(offset) || offset < 0) return null;
  return { limit, offset };
}
function publicBook(book) {
  return {
    id: book.id, title: book.title, author: book.author, category: book.category,
    copies: book.copies, available: book.available, coverUrl: book.coverUrl,
    audioUrl: book.audioUrl, added: book.added,
    description: book.description || "", marathon: Boolean(book.marathon), readingDays: Number(book.readingDays || 30),
    pageCount: Number(book.pageCount || 0),
  };
}
function publicReservation(row) {
  if (row?.name !== undefined && row?.pickup_expires_at !== undefined) {
    return {
      id: row.id, userId: row.user_id, bookId: row.book_id, title: row.title,
      name: row.name, phone: row.phone, days: Number(row.days), at: Number(row.at),
      pickupExpiresAt: Number(row.pickup_expires_at),
      returnBy: row.return_by === null ? null : Number(row.return_by),
      status: row.status, returnedAt: row.returned_at === null ? null : Number(row.returned_at),
      pickedUpAt: row.picked_up_at === null ? null : Number(row.picked_up_at),
    };
  }
  return row;
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "https:", "data:", "blob:"],
      mediaSrc: ["'self'", "https:", "blob:"],
      connectSrc: ["'self'", "https:", "http://localhost", "capacitor:"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));
app.use("/api", cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-School-Upload-Token"],
  maxAge: 600,
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api", sameOrigin);
app.use(attachSession);
if (!IS_VERCEL) app.use("/uploads", express.static(UPLOAD_DIR, { fallthrough: false, maxAge: "1d" }));

app.get("/api/app/availability", asyncRoute(async (req, res) => {
  res.json({
    available: false,
    size: 0,
    version: APP_VERSION,
    mediaStorage: IS_VERCEL ? (USE_BLOB_STORAGE ? "vercel-blob" : "unavailable") : "local",
    pdfStorage: IS_VERCEL ? (USE_PRIVATE_PDF_STORAGE ? "vercel-private-blob" : "unavailable") : "local",
    databaseConfigured: store.configured !== false,
  });
}));
app.post("/api/blob-upload", asyncRoute(async (req, res) => {
  if (!USE_BLOB_STORAGE) return res.status(503).json({ error: "Vercel Blob is not connected to this deployment" });
  const requestedType = req.body?.payload?.clientPayload;
  const privatePdfUpload = requestedType === "pdf";
  if (privatePdfUpload && !USE_PRIVATE_PDF_STORAGE) return res.status(503).json({ error: "PDF uchun Private Blob ulanmagan" });
  const response = await handleUpload({
    token: privatePdfUpload ? PRIVATE_BLOB_TOKEN : process.env.BLOB_READ_WRITE_TOKEN,
    body: req.body,
    request: req,
    onBeforeGenerateToken: async (pathname, clientPayload) => {
      const uploadToken = readBlobUploadToken(req.get("x-school-upload-token"));
      if (!uploadToken || uploadToken.type !== clientPayload) throw new Error("Administrator upload authorization expired");
      if (!["cover", "audio", "pdf"].includes(clientPayload) || !pathname.startsWith(`${clientPayload}/`)) {
        throw new Error("Invalid media upload");
      }
      if (clientPayload === "pdf" && !USE_PRIVATE_PDF_STORAGE) throw new Error("PDF uchun Private Blob ulanmagan");
      const allowedContentTypes = Object.keys(mediaTypes).filter((type) => (
        clientPayload === "cover" ? type.startsWith("image/") : clientPayload === "audio" ? type.startsWith("audio/") : type === "application/pdf"
      ));
      if (clientPayload === "pdf") allowedContentTypes.push("application/octet-stream");
      return {
        allowedContentTypes,
        maximumSizeInBytes: clientPayload === "cover" ? 10 * 1024 * 1024 : clientPayload === "audio" ? 20 * 1024 * 1024 : MAX_PDF_SIZE,
        addRandomSuffix: true,
        tokenPayload: JSON.stringify({ type: clientPayload }),
      };
    },
  });
  res.json(response);
}));
app.post("/api/blob-upload-token", requireAdmin, (req, res) => {
  if (!USE_BLOB_STORAGE) return res.status(503).json({ error: "Vercel Blob is not connected to this deployment" });
  if (!["cover", "audio", "pdf"].includes(req.body?.type)) return res.status(400).json({ error: "Invalid media upload type" });
  if (req.body.type === "pdf" && !USE_PRIVATE_PDF_STORAGE) return res.status(503).json({ error: "PDF uchun alohida Private Blob ulash kerak" });
  res.json({ token: createBlobUploadToken(req.body.type) });
});
app.post("/api/blob-delete", requireAdmin, asyncRoute(async (req, res) => {
  if (!USE_BLOB_STORAGE && !USE_PRIVATE_PDF_STORAGE) return res.status(503).json({ error: "Vercel Blob is not connected to this deployment" });
  if (isPrivateBlobUrl(req.body?.url)) {
    if (!USE_PRIVATE_PDF_STORAGE) return res.status(503).json({ error: "Private PDF Blob ulanmagan" });
  } else if (!isPublicBlobUrl(req.body?.url)) return res.status(400).json({ error: "Invalid media URL" });
  await removeFile(req.body.url);
  res.json({ ok: true });
}));
app.get("/read/:bookId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "read.html"));
});
app.use(express.static(path.join(__dirname, "public"), { etag: true, maxAge: "1h" }));

app.get("/api/books", asyncRoute(async (req, res) => {
  const page = parsePage(req);
  if (req.query.limit !== undefined || req.query.offset !== undefined) {
    if (!page) return res.status(400).json({ error: "Invalid page parameters" });
    const result = await store.listBooks({
      search: cleanText(req.query.search, 120),
      category: cleanText(req.query.category, 50),
      audioOnly: req.query.audioOnly === "1",
      ...page,
    });
    return res.json({ items: result.books.map(publicBook), total: result.total, limit: page.limit, offset: page.offset });
  }
  res.json((await store.allBooks()).map(publicBook));
}));
app.get("/api/books/categories", asyncRoute(async (req, res) => res.json(await store.categories())));
app.post("/api/auth/register", limiter(5, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const name = cleanText(req.body?.name, 60);
  const phone = cleanText(req.body?.phone, 20);
  const grade = cleanText(req.body?.grade, 20);
  const password = req.body?.password;
  if (name.length < 2) return res.status(400).json({ error: "Enter your full name" });
  if (!phoneIsValid(phone)) return res.status(400).json({ error: "Enter a valid +998 phone number" });
  if (typeof password !== "string" || password.length < 6 || password.length > 128) return res.status(400).json({ error: "Password must be 6-128 characters" });
  if (await store.userByPhone(phone)) return res.status(409).json({ error: "An account with this phone number already exists" });
  const user = { id: uid(), name, phone, grade, passwordHash: await hashPassword(password), createdAt: Date.now() };
  try { await store.createUser(user); }
  catch (error) {
    if (["SQLITE_CONSTRAINT_UNIQUE", "23505"].includes(error.code)) return res.status(409).json({ error: "An account with this phone number already exists" });
    throw error;
  }
  const sessionUser = { id: user.id, role: "student", name: user.name, phone: user.phone, grade: user.grade };
  await createSession(req, res, sessionUser, true);
  res.status(201).json({ user: sessionUser });
}));
app.post("/api/auth/login", limiter(8, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const phone = cleanText(req.body?.phone, 20);
  const password = req.body?.password;
  if (!phoneIsValid(phone) || typeof password !== "string" || password.length > 128) return res.status(401).json({ error: "Wrong phone number or password" });
  const user = await store.userByPhone(phone);
  if (!user || !(await verifyPassword(password, user.passwordHash))) return res.status(401).json({ error: "Wrong phone number or password" });
  const sessionUser = { id: user.id, role: "student", name: user.name, phone: user.phone, grade: user.grade };
  await createSession(req, res, sessionUser, req.body?.stay === true);
  res.json({ user: sessionUser });
}));
app.post("/api/admin/login", limiter(8, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  if (ADMIN_PASS.length < 12) return res.status(503).json({ error: "Administrator login is not configured" });
  const username = req.body?.username;
  const password = req.body?.password;
  if (typeof username !== "string" || typeof password !== "string" || !safeEqual(username, ADMIN_USER) || !safeEqual(password, ADMIN_PASS)) {
    return res.status(401).json({ error: "Wrong login or password" });
  }
  const sessionUser = { role: "admin", name: "Librarian" };
  await createSession(req, res, sessionUser, false);
  res.json({ user: sessionUser });
}));
app.get("/api/auth/me", (req, res) => res.json({ user: req.user || null }));
app.post("/api/auth/logout", requireAuth, asyncRoute(async (req, res) => {
  await store.deleteSession(req.sessionToken);
  clearSessionCookie(req, res);
  res.json({ ok: true });
}));

app.post("/api/orders", requireStudent, limiter(10, 60 * 1000), asyncRoute(async (req, res) => {
  const bookId = cleanText(req.body?.bookId, 80);
  const book = await store.getBook(bookId);
  const days = Number(req.body?.days);
  if (!book) return res.status(400).json({ error: "Book not found" });
  if (!Number.isInteger(days) || days < 1 || days > 30) return res.status(400).json({ error: "Days must be 1-30" });
  if (book.available < 1) return res.status(409).json({ error: "This book is out of stock" });
  const at = Date.now();
  const order = {
    id: uid(), userId: req.user.id, bookId, title: book.title, name: req.user.name,
    phone: req.user.phone, days, at, returnBy: at + days * 864e5, status: "new",
  };
  const created = await store.createOrder(order);
  if (!created) return res.status(409).json({ error: "This book is out of stock" });
  res.status(201).json({ ok: true, order: created });
}));
app.get("/api/orders/mine", requireStudent, asyncRoute(async (req, res) => res.json(await store.ordersForUser(req.user.id))));
app.get("/api/orders", requireAdmin, asyncRoute(async (req, res) => res.json(await store.listOrders({ search: cleanText(req.query.search, 120) }))));
app.post("/api/reservations", requireStudent, limiter(10, 60 * 1000), asyncRoute(async (req, res) => {
  await store.expireReservations();
  const bookId = cleanText(req.body?.bookId, 80);
  const days = Number(req.body?.days);
  const book = await store.getBook(bookId);
  if (!book) return res.status(400).json({ error: "Book not found" });
  if (!Number.isInteger(days) || days < 1 || days > 30) return res.status(400).json({ error: "Days must be from 1 to 30" });
  const at = Date.now();
  const result = await store.createReservation({
    id: uid(), userId: req.user.id, bookId, title: book.title,
    name: req.user.name, phone: req.user.phone, days, at,
  }, RESERVATION_HOLD_DAYS);
  if (result.queued) return res.status(202).json({ ok: true, queued: true, message: "Kitob tugaganda navbatga qo‘shildingiz" });
  res.status(201).json({ ok: true, queued: false, reservation: publicReservation(result.reservation) });
}));
app.get("/api/reservations/mine", requireStudent, asyncRoute(async (req, res) => {
  await store.expireReservations();
  const rows = await store.reservationsForUser(req.user.id);
  res.json(rows.map(publicReservation));
}));
app.get("/api/reservations", requireAdmin, asyncRoute(async (req, res) => {
  await store.expireReservations();
  const rows = await store.listReservations();
  res.json(rows.map(publicReservation));
}));
app.patch("/api/reservations/:id/status", requireAdmin, asyncRoute(async (req, res) => {
  const status = req.body?.status;
  if (!["taken", "returned", "cancelled"].includes(status)) return res.status(400).json({ error: "Invalid reservation status" });
  const reservation = await store.updateReservationStatus(req.params.id, status);
  if (!reservation) return res.status(404).json({ error: "Reservation not found" });
  res.json(publicReservation(reservation));
}));
app.patch("/api/orders/:id/status", requireAdmin, asyncRoute(async (req, res) => {
  const status = req.body?.status;
  if (!["new", "taken", "returned"].includes(status)) return res.status(400).json({ error: "Invalid order status" });
  const order = await store.getOrder(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (order.status === "returned" && status !== "returned") return res.status(409).json({ error: "A returned order cannot be reopened" });
  const updated = await store.updateOrderStatus(order.id, status, status === "returned" ? Date.now() : null);
  res.json({ ok: true, order: updated });
}));
app.delete("/api/orders/:id", requireAdmin, asyncRoute(async (req, res) => {
  if (!await store.deleteOrder(req.params.id)) return res.status(404).json({ error: "Order not found" });
  res.json({ ok: true });
}));

app.get("/api/admin/stats", requireAdmin, asyncRoute(async (req, res) => res.json(await store.dashboardStats())));
app.get("/api/admin/students", requireAdmin, asyncRoute(async (req, res) => res.json(await store.listStudents())));
app.get("/api/admin/books/:id/quiz", requireAdmin, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  const config = await store.quizConfig(book.id);
  const questions = await store.quizQuestions(book.id);
  res.json({
    passMark: config?.passMark || 70,
    timeLimit: config?.timeLimit || 0,
    maxAttempts: config?.maxAttempts || 3,
    questions,
  });
}));
app.put("/api/admin/books/:id/quiz", requireAdmin, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  const passMark = Number(req.body?.passMark);
  const timeLimit = Number(req.body?.timeLimit);
  const maxAttempts = Number(req.body?.maxAttempts);
  const rawQuestions = Array.isArray(req.body?.questions) ? req.body.questions : [];
  if (!Number.isInteger(passMark) || passMark < 1 || passMark > 100 ||
      !Number.isInteger(timeLimit) || timeLimit < 0 || timeLimit > 180 ||
      !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10 ||
      rawQuestions.length !== 30) {
    return res.status(400).json({ error: "A quiz must have exactly 30 questions and valid settings" });
  }
  const questions = [];
  for (const item of rawQuestions) {
    const question = cleanText(item?.question, 500);
    const options = Array.isArray(item?.options) ? item.options.map((option) => cleanText(option, 300)) : [];
    const correct = Number(item?.correct);
    if (!question || options.length !== 4 || options.some((option) => !option) || !Number.isInteger(correct) || correct < 0 || correct > 3) {
      return res.status(400).json({ error: "Each question needs text, 4 options, and 1 correct answer" });
    }
    questions.push({ question, options, correct });
  }
  await store.saveQuiz(book.id, { passMark, timeLimit, maxAttempts }, questions);
  res.json({ ok: true });
}));

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = crypto.randomInt(index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}
app.get("/api/books/:id/quiz", requireStudent, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  const config = await store.quizConfig(book.id);
  const questions = await store.quizQuestions(book.id);
  if (!config || questions.length !== 30) return res.status(404).json({ error: "Quiz is not ready for this book" });
  const attemptCount = await store.quizAttemptCount(req.user.id, book.id);
  if (attemptCount >= config.maxAttempts) return res.status(403).json({ error: "Maximum quiz attempts reached" });
  res.json({
    passMark: config.passMark,
    timeLimit: config.timeLimit,
    maxAttempts: config.maxAttempts,
    attempt: attemptCount + 1,
    questions: shuffle(questions).map((item) => {
      const options = shuffle(item.options.map((text, id) => ({ id, text })));
      return { id: item.id, question: item.question, options };
    }),
  });
}));

app.post("/api/books/:id/quiz/submit", requireStudent, limiter(12, 10 * 60 * 1000), asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  const config = await store.quizConfig(book.id);
  const questions = await store.quizQuestions(book.id);
  if (!config || questions.length !== 30) return res.status(404).json({ error: "Quiz is not ready" });
  const attemptCount = await store.quizAttemptCount(req.user.id, book.id);
  if (attemptCount >= config.maxAttempts) return res.status(403).json({ error: "Maximum quiz attempts reached" });
  const answers = req.body?.answers;
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    return res.status(400).json({ error: "Answer all 30 questions" });
  }
  let correctCount = 0;
  for (const item of questions) {
    const answer = answers.find((entry) => entry.id === item.id);
    if (answer && Number(answer.option) === item.correct) correctCount += 1;
  }
  const score = Math.round((correctCount / questions.length) * 100);
  const passed = score >= config.passMark;
  await store.recordQuizAttempt({ id: uid(), userId: req.user.id, bookId: book.id, score, passed, attemptedAt: Date.now() });
  if (passed) await store.markFinished(req.user.id, book.id, Date.now());
  res.set("Cache-Control", "no-store");
  res.json({ score, passed, correctCount, totalQuestions: questions.length, passMark: config.passMark, attemptsLeft: Math.max(0, config.maxAttempts - attemptCount - 1) });
}));

app.get("/api/marathon", asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  res.json(marathon || null);
}));
app.post("/api/marathon/join", requireStudent, asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  if (!marathon) return res.status(404).json({ error: "Marathon not found" });
  if (marathon.status !== "running") return res.status(409).json({ error: "Marathon has not started" });
  await store.joinMarathon(marathon.id, req.user.id, Date.now());
  res.json(await store.marathonProgress(marathon.id, req.user.id));
}));
app.get("/api/marathon/progress", requireStudent, asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  if (!marathon) return res.status(404).json({ error: "Marathon not found" });
  res.json(await store.marathonProgress(marathon.id, req.user.id));
}));
app.put("/api/admin/marathon", requireAdmin, asyncRoute(async (req, res) => {
  const title = cleanText(req.body?.title, 120);
  const description = cleanText(req.body?.description, 1000);
  const prizeText = cleanText(req.body?.prizeText, 300);
  const durationDays = Number(req.body?.durationDays);
  const bookIds = Array.isArray(req.body?.bookIds) ? [...new Set(req.body.bookIds.map((id) => cleanText(id, 80)).filter(Boolean))] : [];
  if (!title || !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 90 || bookIds.length !== 5) {
    return res.status(400).json({ error: "A marathon needs a title, duration and exactly 5 different books" });
  }
  for (const bookId of bookIds) {
    const book = await store.getBook(bookId);
    if (!book?.marathon) return res.status(400).json({ error: "All marathon books must be marked as marathon books" });
  }
  const existing = await store.getMarathon();
  await store.saveMarathon({
    id: existing?.id || uid(), title, description, prizeText,
    durationDays: durationDays || 10, bookIds,
  });
  res.json(await store.getMarathon(existing?.id || undefined));
}));
app.post("/api/admin/marathon/start", requireAdmin, asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  if (!marathon) return res.status(404).json({ error: "Marathon not found" });
  res.json(await store.startMarathon(marathon.id, Date.now()));
}));
app.post("/api/admin/marathon/stop", requireAdmin, asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  if (!marathon) return res.status(404).json({ error: "Marathon not found" });
  res.json(await store.stopMarathon(marathon.id));
}));
app.post("/api/admin/marathon/reset", requireAdmin, asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  if (!marathon) return res.status(404).json({ error: "Marathon not found" });
  res.json(await store.resetMarathon(marathon.id));
}));

app.get("/api/ranking/marathon", asyncRoute(async (req, res) => {
  const marathon = await store.getMarathon();
  res.json(marathon ? await store.marathonRanking(marathon.id) : []);
}));
app.get("/api/ranking/overall", asyncRoute(async (req, res) => {
  const period = req.query.period === "month" ? "month" : "all";
  res.json(await store.overallRanking(period));
}));

const bookUpload = upload.fields([{ name: "cover", maxCount: 1 }, { name: "audio", maxCount: 1 }, { name: "pdf", maxCount: 1 }]);
app.post("/api/books", requireAdmin, bookUpload, asyncRoute(async (req, res) => {
  const title = cleanText(req.body?.title, 120);
  const author = cleanText(req.body?.author, 80) || "Unknown";
  const category = cleanText(req.body?.category, 50) || "Boshqa";
  const description = cleanText(req.body?.description, 2000);
  const marathon = parseMarathon(req.body?.marathon);
  const readingDays = parseReadingDays(req.body?.readingDays, 30);
  const copies = parseCopies(req.body?.copies, 1);
  if (!title || copies === null || readingDays === null) {
    await removeUploadedFiles(req.files);
    return res.status(400).json({ error: !title ? "Title required" : copies === null ? "Copies must be a whole number from 0 to 10000" : "Reading window must be from 1 to 365 days" });
  }
  const files = req.files || {};
  const requestedUrls = [req.body?.coverUrl, req.body?.audioUrl].filter(Boolean);
  if (IS_VERCEL && req.body?.pdfUrl && (!USE_PRIVATE_PDF_STORAGE || !isPrivateBlobUrl(req.body.pdfUrl))) {
    return res.status(400).json({ error: "PDF Private Blob manzili noto‘g‘ri yoki Private Blob ulanmagan." });
  }
  if (IS_VERCEL && requestedUrls.some((url) => !isPublicBlobUrl(url))) {
    return res.status(400).json({ error: "Book media must use a Vercel Blob URL" });
  }
  let coverUrl;
  let audioUrl;
  let storedPdf;
  const bookId = uid();
  try {
    coverUrl = files.cover ? await storeUploadedFile(files.cover[0], "cover") : (IS_VERCEL ? req.body?.coverUrl || null : null);
    audioUrl = files.audio ? await storeUploadedFile(files.audio[0], "audio") : (IS_VERCEL ? req.body?.audioUrl || null : null);
    let pdfUrl = null;
    let textUrl = null;
    let pageCount = 0;
    if (files.pdf?.[0] || req.body?.pdfUrl) {
      const pdf = await storePrivatePdf(IS_VERCEL ? req.body.pdfUrl : files.pdf[0], bookId);
      storedPdf = pdf;
      pdfUrl = pdf?.pdfUrl || null;
      textUrl = pdf?.textUrl || null;
      pageCount = pdf?.pageCount || 0;
    }
    const book = {
      id: bookId, title, author, category, copies, available: copies, added: Date.now(), coverUrl, audioUrl,
      description, marathon, readingDays, textUrl,
      pdfUrl, pageCount,
    };
    const created = await store.createBook(book);
    res.status(201).json({ ...publicBook(created), textAvailable: Boolean(created.textUrl) });
  } catch (error) {
    await removeUploadedFiles(files);
    if (IS_VERCEL) {
      for (const url of [coverUrl, audioUrl].filter(isPublicBlobUrl)) await removeFile(url);
      if (storedPdf) await removePrivatePdf({ id: bookId, ...storedPdf });
    }
    throw error;
  }
}));
app.put("/api/books/:id", requireAdmin, bookUpload, asyncRoute(async (req, res) => {
  const previous = await store.getBook(req.params.id);
  if (!previous) {
    await removeUploadedFiles(req.files);
    return res.status(404).json({ error: "Book not found" });
  }
  const title = req.body?.title === undefined ? previous.title : cleanText(req.body.title, 120);
  const author = req.body?.author === undefined ? previous.author : (cleanText(req.body.author, 80) || "Unknown");
  const category = req.body?.category === undefined ? previous.category : (cleanText(req.body.category, 50) || "Boshqa");
  const description = req.body?.description === undefined ? (previous.description || "") : cleanText(req.body.description, 2000);
  const marathon = req.body?.marathon === undefined ? Boolean(previous.marathon) : parseMarathon(req.body.marathon);
  const readingDays = parseReadingDays(req.body?.readingDays, previous.readingDays || 30);
  const copies = parseCopies(req.body?.copies, previous.copies);
  if (!title || copies === null || readingDays === null) {
    await removeUploadedFiles(req.files);
    return res.status(400).json({ error: !title ? "Title required" : copies === null ? "Copies must be a whole number from 0 to 10000" : "Reading window must be from 1 to 365 days" });
  }
  const activeOrders = previous.copies - previous.available;
  if (copies < activeOrders) {
    await removeUploadedFiles(req.files);
    return res.status(409).json({ error: "Copies cannot be lower than the number of books currently checked out" });
  }
  const files = req.files || {};
  const requestedUrls = [req.body?.coverUrl, req.body?.audioUrl].filter(Boolean);
  if (IS_VERCEL && req.body?.pdfUrl && (!USE_PRIVATE_PDF_STORAGE || !isPrivateBlobUrl(req.body.pdfUrl))) {
    return res.status(400).json({ error: "PDF Private Blob manzili noto‘g‘ri yoki Private Blob ulanmagan." });
  }
  if (IS_VERCEL && requestedUrls.some((url) => !isPublicBlobUrl(url))) {
    return res.status(400).json({ error: "Book media must use a Vercel Blob URL" });
  }
  let coverUrl;
  let audioUrl;
  let storedPdf;
  try {
    coverUrl = files.cover ? await storeUploadedFile(files.cover[0], "cover") : (IS_VERCEL ? req.body?.coverUrl || previous.coverUrl : previous.coverUrl);
    audioUrl = files.audio ? await storeUploadedFile(files.audio[0], "audio") : (IS_VERCEL ? req.body?.audioUrl || previous.audioUrl : previous.audioUrl);
    let pdfUrl = previous.pdfUrl || null;
    let textUrl = previous.textUrl || null;
    let pageCount = previous.pageCount || 0;
    if (files.pdf?.[0] || req.body?.pdfUrl) {
      const pdf = await storePrivatePdf(IS_VERCEL ? req.body.pdfUrl : files.pdf[0], previous.id);
      storedPdf = pdf;
      pdfUrl = pdf?.pdfUrl || null;
      textUrl = pdf?.textUrl || null;
      pageCount = pdf?.pageCount || 0;
    }
    const updated = await store.updateBook({ ...previous, id: previous.id, title, author, category, copies, available: copies - activeOrders, coverUrl, audioUrl, pdfUrl, textUrl, pageCount, description, marathon, readingDays });
    if (storedPdf && previous.pdfUrl && previous.pdfUrl !== pdfUrl) await removePrivatePdf(previous);
    if (coverUrl !== previous.coverUrl) await removeFile(previous.coverUrl);
    if (audioUrl !== previous.audioUrl) await removeFile(previous.audioUrl);
    res.json({ ...publicBook(updated), textAvailable: Boolean(updated.textUrl) });
  } catch (error) {
    await removeUploadedFiles(files);
    if (IS_VERCEL) {
      if (storedPdf) await removePrivatePdf({ id: previous.id, ...storedPdf });
      for (const url of [coverUrl !== previous.coverUrl ? coverUrl : null, audioUrl !== previous.audioUrl ? audioUrl : null].filter(isPublicBlobUrl)) {
        await removeFile(url);
      }
    }
    throw error;
  }
}));
app.delete("/api/books/:id", requireAdmin, asyncRoute(async (req, res) => {
  const book = await store.deleteBook(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  await removeFile(book.coverUrl);
  await removeFile(book.audioUrl);
  if (isPublicBlobUrl(book.pdfUrl)) await removeFile(book.pdfUrl);
  await removePrivatePdf(book);
  res.json({ ok: true });
}));

app.post("/api/read/:bookId/start", requireStudent, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.bookId);
  if (!book || !book.pageCount || !book.pdfUrl) return res.status(404).json({ error: "Virtual reader is not available for this book" });
  const now = Date.now();
  const active = await store.activeBorrow(req.user.id, book.id, now);
  const startedAt = active?.startedAt || now;
  const endAt = active?.endAt || now + (book.readingDays || 30) * 864e5;
  const borrow = await store.startBorrow({ id: uid(), userId: req.user.id, bookId: book.id, startedAt, endAt });
  res.json({
    ok: true,
    token: createReaderToken(req.user.id, book.id),
    totalPages: book.pageCount,
    textAvailable: Boolean(book.textUrl),
    lastPage: borrow?.lastPage || 1,
    progress: borrow?.progress || 0,
    endAt,
  });
}));

app.get("/api/read/:bookId/token", requireStudent, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.bookId);
  if (!book || !book.pageCount) return res.status(404).json({ error: "Reader not found" });
  const borrow = await store.activeBorrow(req.user.id, book.id);
  if (!borrow) return res.status(403).json({ error: "Your reading window has expired" });
  res.set("Cache-Control", "no-store");
  res.json({
    token: createReaderToken(req.user.id, book.id),
    totalPages: book.pageCount,
    textAvailable: Boolean(book.textUrl),
    title: book.title,
    readerName: req.user.name,
    readerPhoneLastTwo: String(req.user.phone || "").slice(-2),
    lastPage: borrow.lastPage,
    progress: borrow.progress,
    endAt: borrow.endAt,
  });
}));

app.post("/api/read/:bookId/progress", requireStudent, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.bookId);
  if (!book) return res.status(404).json({ error: "Reader not found" });
  const borrow = await store.activeBorrow(req.user.id, book.id);
  if (!borrow) return res.status(403).json({ error: "Your reading window has expired" });
  const page = Number(req.body?.page);
  const progress = Number(req.body?.progress);
  if (!Number.isInteger(page) || page < 1 || page > book.pageCount || !Number.isFinite(progress)) {
    return res.status(400).json({ error: "Invalid reading progress" });
  }
  await store.saveBorrowProgress(req.user.id, book.id, page, Math.max(0, Math.min(100, Math.round(progress))));
  res.set("Cache-Control", "no-store");
  res.json({ ok: true });
}));

app.get("/api/read/:bookId/text", requireStudent, asyncRoute(async (req, res, next) => {
  const book = await store.getBook(req.params.bookId);
  if (!book?.textUrl) return res.status(404).json({ error: "Text reader is not available for this book" });
  const token = readReaderToken(req.query.token);
  if (!token || token.userId !== req.user.id || token.bookId !== book.id) {
    return res.status(403).json({ error: "Reader session expired" });
  }
  const borrow = await store.activeBorrow(req.user.id, book.id);
  if (!borrow) return res.status(403).json({ error: "Your reading window has expired" });
  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Content-Type": "application/json; charset=utf-8",
  });
  if (IS_VERCEL) {
    if (!USE_PRIVATE_PDF_STORAGE || !isPrivateBlobUrl(book.textUrl)) {
      return res.status(503).json({ error: "Private text storage is not configured" });
    }
    const blob = await getBlob(book.textUrl, {
      access: "private", token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID,
    });
    if (!blob || blob.statusCode !== 200) return res.status(404).json({ error: "Book text not found" });
    const stream = Readable.fromWeb(blob.stream);
    stream.on("error", next);
    return stream.pipe(res);
  }
  if (!fs.existsSync(book.textUrl)) return res.status(404).json({ error: "Book text not found" });
  const stream = fs.createReadStream(book.textUrl);
  stream.on("error", next);
  return stream.pipe(res);
}));

app.get("/api/read/:bookId/page/:n", requireStudent, asyncRoute(async (req, res) => {
  const book = await store.getBook(req.params.bookId);
  if (!book || !book.pageCount) return res.status(404).json({ error: "Reader not found" });
  const token = readReaderToken(req.query.token);
  if (!token || token.userId !== req.user.id || token.bookId !== book.id) {
    return res.status(403).json({ error: "Reader session expired" });
  }
  const borrow = await store.activeBorrow(req.user.id, book.id);
  if (!borrow) return res.status(403).json({ error: "Your reading window has expired" });
  const page = Number(req.params.n);
  if (!Number.isInteger(page) || page < 1 || page > book.pageCount) return res.status(404).json({ error: "Page not found" });
  if (IS_VERCEL) {
    if (!USE_PRIVATE_PDF_STORAGE || !isPrivateBlobUrl(book.pdfUrl)) return res.status(503).json({ error: "PDF Private Blob is not configured" });
    const blob = await getBlob(privatePdfPagePath(book.id, page, book.pdfUrl), {
      access: "private", token: PRIVATE_BLOB_TOKEN, storeId: PRIVATE_BLOB_STORE_ID,
    });
    if (!blob || blob.statusCode !== 200) return res.status(404).json({ error: "Page image not found" });
    res.set({
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      "Pragma": "no-cache",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "image/jpeg",
    });
    return Readable.fromWeb(blob.stream).pipe(res);
  }
  const pageFile = path.join(localPdfPageDir(book.id, book.pdfUrl), `${page}.jpg`);
  const legacyPageFile = path.join(PDF_PAGE_DIR, book.id, `${page}.jpg`);
  const availablePageFile = fs.existsSync(pageFile) ? pageFile : legacyPageFile;
  if (!fs.existsSync(availablePageFile)) return res.status(404).json({ error: "Page image not found" });
  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    "Pragma": "no-cache",
    "Content-Disposition": "inline",
  });
  res.type("image/jpeg");
  res.sendFile(availablePageFile);
}));

app.use("/api", (req, res) => res.status(404).json({ error: "API route not found" }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Fayl hajmi chegaradan oshib ketdi. Muqova 10 MB, audio 20 MB, PDF 100 MB dan katta bo‘lmasin." });
  }
  if (error.code === "DATABASE_NOT_CONFIGURED") {
    return res.status(503).json({
      error: "Database is not connected",
      setup: "Set SUPABASE_DB_URL or POSTGRES_URL in Vercel Project Settings > Environment Variables",
    });
  }
  const status = error instanceof multer.MulterError
    ? 400
    : Number.isInteger(error.status) && error.status >= 400 && error.status < 600
      ? error.status
      : 500;
  if (status >= 500) console.error("Request failed:", error);
  removeUploadedFiles(req.files).then(() => {
    res.status(status).json({ error: status >= 500 ? "Internal server error" : error.message || "Request failed" });
  }).catch((cleanupError) => {
    console.error("Failed to remove rejected upload:", cleanupError.message);
    res.status(500).json({ error: "Request failed and uploaded media cleanup failed" });
  });
});

module.exports = app;
if (!IS_VERCEL) {
  const server = app.listen(PORT, () => console.log(`School library running at http://localhost:${PORT}`));
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => server.close(async () => {
      await store.close();
      process.exit(0);
    }));
  }
}
