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
const store = require("./db/store");

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "";
const APP_VERSION = process.env.APP_VERSION || "1.0";
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "uploads");
const APK_FILE = path.join(__dirname, "public", "downloads", "school-library.apk");
const SCRYPT = promisify(crypto.scrypt);
const SHORT_SESSION_TTL = 8 * 60 * 60 * 1000;
const LONG_SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const COOKIE_NAME = "school_session";
const isProduction = process.env.NODE_ENV === "production";

if (ADMIN_PASS.length < 12) {
  console.error("Set ADMIN_PASS to a strong password of at least 12 characters before starting the server.");
  process.exit(1);
}

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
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
};
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, callback) => callback(null, `${uid()}${mediaTypes[file.mimetype]}`),
  }),
  limits: { fileSize: 20 * 1024 * 1024, files: 2, fields: 10, fieldSize: 2048 },
  fileFilter: (req, file, callback) => {
    const validField = file.fieldname === "cover"
      ? file.mimetype.startsWith("image/")
      : file.fieldname === "audio" && file.mimetype.startsWith("audio/");
    if (!mediaTypes[file.mimetype] || !validField) return callback(new Error("Unsupported image or audio file type"));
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
function attachSession(req, res, next) {
  const token = readCookie(req, COOKIE_NAME);
  const tokenHash = token ? hashSessionToken(token) : "";
  const session = tokenHash ? store.getSession(tokenHash) : null;
  if (!session) return next();
  if (session.expires_at <= Date.now()) {
    store.deleteSession(tokenHash);
    clearSessionCookie(req, res);
    return next();
  }
  if (session.role === "admin") {
    req.user = { role: "admin", name: "Librarian" };
  } else {
    const user = store.userById(session.user_id);
    if (!user) {
      store.deleteSession(tokenHash);
      clearSessionCookie(req, res);
      return next();
    }
    req.user = { id: user.id, role: "student", name: user.name, phone: user.phone, grade: user.grade };
  }
  req.sessionToken = tokenHash;
  next();
}
function createSession(req, res, user, staySignedIn) {
  const token = crypto.randomBytes(32).toString("hex");
  const ttl = staySignedIn ? LONG_SESSION_TTL : SHORT_SESSION_TTL;
  store.saveSession(hashSessionToken(token), { userId: user.id, role: user.role, expiresAt: Date.now() + ttl });
  store.removeExpiredSessions();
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
function removeFile(url) {
  if (!url) return;
  const file = path.join(UPLOAD_DIR, path.basename(url));
  try { fs.unlinkSync(file); } catch (error) { if (error.code !== "ENOENT") throw error; }
}
function removeUploadedFiles(files) {
  if (!files) return;
  for (const entries of Object.values(files)) for (const file of entries) {
    try { fs.unlinkSync(file.path); } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}
function parseCopies(value, fallback = 1) {
  const copies = value === undefined || value === "" ? fallback : Number(value);
  return Number.isInteger(copies) && copies >= 0 && copies <= 10000 ? copies : null;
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
  };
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
      imgSrc: ["'self'", "data:", "blob:"],
      mediaSrc: ["'self'", "blob:"],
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
  allowedHeaders: ["Content-Type"],
  maxAge: 600,
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api", sameOrigin);
app.use(attachSession);
app.use("/uploads", express.static(UPLOAD_DIR, { fallthrough: false, maxAge: "1d" }));

app.get("/api/app/availability", (req, res) => {
  let size = 0;
  try { size = fs.statSync(path.join(__dirname, "public", "downloads", "school-library.apk")).size; }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  res.json({ available: size > 0, size, version: APP_VERSION });
});
app.get("/downloads/school-library.apk", (req, res, next) => {
  const apkFile = path.join(__dirname, "public", "downloads", "school-library.apk");
  if (!fs.existsSync(apkFile)) return res.status(404).json({ error: "The Android app is not available yet" });
  res.type("application/vnd.android.package-archive");
  res.download(apkFile, "school-library.apk", (error) => { if (error && !res.headersSent) next(error); });
});
app.use(express.static(path.join(__dirname, "public"), { etag: true, maxAge: "1h" }));

app.get("/api/books", (req, res) => {
  const page = parsePage(req);
  if (req.query.limit !== undefined || req.query.offset !== undefined) {
    if (!page) return res.status(400).json({ error: "Invalid page parameters" });
    const result = store.listBooks({
      search: cleanText(req.query.search, 120),
      category: cleanText(req.query.category, 50),
      audioOnly: req.query.audioOnly === "1",
      ...page,
    });
    return res.json({ items: result.books, total: result.total, limit: page.limit, offset: page.offset });
  }
  res.json(store.allBooks());
});
app.get("/api/books/categories", (req, res) => res.json(store.categories()));
app.post("/api/auth/register", limiter(5, 15 * 60 * 1000), async (req, res, next) => {
  try {
    const name = cleanText(req.body?.name, 60);
    const phone = cleanText(req.body?.phone, 20);
    const grade = cleanText(req.body?.grade, 20);
    const password = req.body?.password;
    if (name.length < 2) return res.status(400).json({ error: "Enter your full name" });
    if (!phoneIsValid(phone)) return res.status(400).json({ error: "Enter a valid +998 phone number" });
    if (typeof password !== "string" || password.length < 6 || password.length > 128) return res.status(400).json({ error: "Password must be 6-128 characters" });
    if (store.userByPhone(phone)) return res.status(409).json({ error: "An account with this phone number already exists" });
    const user = { id: uid(), name, phone, grade, passwordHash: await hashPassword(password), createdAt: Date.now() };
    try { store.createUser(user); }
    catch (error) {
      if (error.code === "SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({ error: "An account with this phone number already exists" });
      throw error;
    }
    const sessionUser = { id: user.id, role: "student", name: user.name, phone: user.phone, grade: user.grade };
    createSession(req, res, sessionUser, true);
    res.status(201).json({ user: sessionUser });
  } catch (error) { next(error); }
});
app.post("/api/auth/login", limiter(8, 15 * 60 * 1000), async (req, res, next) => {
  try {
    const phone = cleanText(req.body?.phone, 20);
    const password = req.body?.password;
    if (!phoneIsValid(phone) || typeof password !== "string" || password.length > 128) return res.status(401).json({ error: "Wrong phone number or password" });
    const user = store.userByPhone(phone);
    if (!user || !(await verifyPassword(password, user.passwordHash))) return res.status(401).json({ error: "Wrong phone number or password" });
    const sessionUser = { id: user.id, role: "student", name: user.name, phone: user.phone, grade: user.grade };
    createSession(req, res, sessionUser, req.body?.stay === true);
    res.json({ user: sessionUser });
  } catch (error) { next(error); }
});
app.post("/api/admin/login", limiter(8, 15 * 60 * 1000), (req, res) => {
  const username = req.body?.username;
  const password = req.body?.password;
  if (typeof username !== "string" || typeof password !== "string" || !safeEqual(username, ADMIN_USER) || !safeEqual(password, ADMIN_PASS)) {
    return res.status(401).json({ error: "Wrong login or password" });
  }
  const sessionUser = { role: "admin", name: "Librarian" };
  createSession(req, res, sessionUser, false);
  res.json({ user: sessionUser });
});
app.get("/api/auth/me", (req, res) => res.json({ user: req.user || null }));
app.post("/api/auth/logout", requireAuth, (req, res) => {
  store.deleteSession(req.sessionToken);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.post("/api/orders", requireStudent, limiter(10, 60 * 1000), (req, res) => {
  const bookId = cleanText(req.body?.bookId, 80);
  const book = store.getBook(bookId);
  const days = Number(req.body?.days);
  if (!book) return res.status(400).json({ error: "Book not found" });
  if (!Number.isInteger(days) || days < 1 || days > 30) return res.status(400).json({ error: "Days must be 1-30" });
  if (book.available < 1) return res.status(409).json({ error: "This book is out of stock" });
  const at = Date.now();
  const order = {
    id: uid(), userId: req.user.id, bookId, title: book.title, name: req.user.name,
    phone: req.user.phone, days, at, returnBy: at + days * 864e5, status: "new",
  };
  const created = store.createOrder(order);
  if (!created) return res.status(409).json({ error: "This book is out of stock" });
  res.status(201).json({ ok: true, order: created });
});
app.get("/api/orders/mine", requireStudent, (req, res) => res.json(store.ordersForUser(req.user.id)));
app.get("/api/orders", requireAdmin, (req, res) => res.json(store.listOrders({ search: cleanText(req.query.search, 120) })));
app.patch("/api/orders/:id/status", requireAdmin, (req, res) => {
  const status = req.body?.status;
  if (!["new", "taken", "returned"].includes(status)) return res.status(400).json({ error: "Invalid order status" });
  const order = store.getOrder(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (order.status === "returned" && status !== "returned") return res.status(409).json({ error: "A returned order cannot be reopened" });
  const updated = store.updateOrderStatus(order.id, status, status === "returned" ? Date.now() : null);
  res.json({ ok: true, order: updated });
});
app.delete("/api/orders/:id", requireAdmin, (req, res) => {
  if (!store.deleteOrder(req.params.id)) return res.status(404).json({ error: "Order not found" });
  res.json({ ok: true });
});

app.get("/api/admin/stats", requireAdmin, (req, res) => res.json(store.dashboardStats()));
app.get("/api/admin/students", requireAdmin, (req, res) => res.json(store.listStudents()));

const bookUpload = upload.fields([{ name: "cover", maxCount: 1 }, { name: "audio", maxCount: 1 }]);
app.post("/api/books", requireAdmin, bookUpload, (req, res, next) => {
  const title = cleanText(req.body?.title, 120);
  const author = cleanText(req.body?.author, 80) || "Unknown";
  const category = cleanText(req.body?.category, 50) || "Boshqa";
  const copies = parseCopies(req.body?.copies, 1);
  if (!title || copies === null) {
    removeUploadedFiles(req.files);
    return res.status(400).json({ error: !title ? "Title required" : "Copies must be a whole number from 0 to 10000" });
  }
  const files = req.files || {};
  const book = {
    id: uid(), title, author, category, copies, available: copies, added: Date.now(),
    coverUrl: files.cover ? `/uploads/${files.cover[0].filename}` : null,
    audioUrl: files.audio ? `/uploads/${files.audio[0].filename}` : null,
  };
  try { res.status(201).json(store.createBook(book)); }
  catch (error) { removeUploadedFiles(req.files); next(error); }
});
app.put("/api/books/:id", requireAdmin, bookUpload, (req, res, next) => {
  const previous = store.getBook(req.params.id);
  if (!previous) {
    removeUploadedFiles(req.files);
    return res.status(404).json({ error: "Book not found" });
  }
  const title = req.body?.title === undefined ? previous.title : cleanText(req.body.title, 120);
  const author = req.body?.author === undefined ? previous.author : (cleanText(req.body.author, 80) || "Unknown");
  const category = req.body?.category === undefined ? previous.category : (cleanText(req.body.category, 50) || "Boshqa");
  const copies = parseCopies(req.body?.copies, previous.copies);
  if (!title || copies === null) {
    removeUploadedFiles(req.files);
    return res.status(400).json({ error: !title ? "Title required" : "Copies must be a whole number from 0 to 10000" });
  }
  const activeOrders = previous.copies - previous.available;
  if (copies < activeOrders) {
    removeUploadedFiles(req.files);
    return res.status(409).json({ error: "Copies cannot be lower than the number of books currently checked out" });
  }
  const files = req.files || {};
  const coverUrl = files.cover ? `/uploads/${files.cover[0].filename}` : previous.coverUrl;
  const audioUrl = files.audio ? `/uploads/${files.audio[0].filename}` : previous.audioUrl;
  try {
    const updated = store.updateBook({ ...previous, id: previous.id, title, author, category, copies, available: copies - activeOrders, coverUrl, audioUrl });
    if (files.cover) removeFile(previous.coverUrl);
    if (files.audio) removeFile(previous.audioUrl);
    res.json(updated);
  } catch (error) {
    removeUploadedFiles(req.files);
    next(error);
  }
});
app.delete("/api/books/:id", requireAdmin, (req, res) => {
  const book = store.deleteBook(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  removeFile(book.coverUrl);
  removeFile(book.audioUrl);
  res.json({ ok: true });
});

app.use("/api", (req, res) => res.status(404).json({ error: "API route not found" }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  try { removeUploadedFiles(req.files); } catch (cleanupError) { console.error("Failed to remove rejected upload:", cleanupError.message); }
  const status = error instanceof multer.MulterError ? 400 : (error.status || 400);
  res.status(status).json({ error: error.message || "Request failed" });
});

const server = app.listen(PORT, () => console.log(`School library running at http://localhost:${PORT}`));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => {
    store.close();
    process.exit(0);
  }));
}
