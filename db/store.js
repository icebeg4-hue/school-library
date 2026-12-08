const postgresUrl =
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.SUPABASE_DB_URL;

if (postgresUrl) {
  module.exports = require("./postgres-store");
} else if (process.env.VERCEL) {
  const error = () => {
    const setupError = new Error("Set POSTGRES_URL or DATABASE_URL in Vercel to connect the library database");
    setupError.code = "DATABASE_NOT_CONFIGURED";
    setupError.status = 503;
    return setupError;
  };
  const reject = async () => { throw error(); };
  module.exports = {
    configured: false,
    init: reject,
    userByPhone: reject,
    userById: reject,
    createUser: reject,
    listBooks: reject,
    allBooks: reject,
    categories: reject,
    getBook: reject,
    createBook: reject,
    updateBook: reject,
    deleteBook: reject,
    createOrder: reject,
    getOrder: reject,
    listOrders: reject,
    ordersForUser: reject,
    updateOrderStatus: reject,
    deleteOrder: reject,
    listStudents: reject,
    dashboardStats: reject,
    saveSession: reject,
    getSession: reject,
    deleteSession: reject,
    removeExpiredSessions: reject,
    startBorrow: reject,
    activeBorrow: reject,
    saveBorrowProgress: reject,
    saveQuiz: reject,
    quizConfig: reject,
    quizQuestions: reject,
    quizAttemptCount: reject,
    recordQuizAttempt: reject,
    markFinished: reject,
    createReservation: reject,
    listReservations: reject,
    reservationsForUser: reject,
    updateReservationStatus: reject,
    expireReservations: reject,
    saveMarathon: reject,
    getMarathon: reject,
    startMarathon: reject,
    stopMarathon: reject,
    resetMarathon: reject,
    joinMarathon: reject,
    marathonParticipant: reject,
    marathonProgress: reject,
    overallRanking: reject,
    marathonRanking: reject,
    close: () => {},
  };
} else {
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, "library.sqlite");
const LEGACY_FILE = path.join(DATA_DIR, "db.json");
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

const db = new Database(DB_FILE);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

db.exec(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    grade TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Boshqa',
    copies INTEGER NOT NULL DEFAULT 1 CHECK (copies >= 0),
    available INTEGER NOT NULL DEFAULT 1 CHECK (available >= 0 AND available <= copies),
    cover_url TEXT,
    audio_url TEXT,
    pdf_url TEXT,
    text_url TEXT,
    page_count INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL DEFAULT '',
    marathon INTEGER NOT NULL DEFAULT 0 CHECK (marathon IN (0, 1)),
    reading_days INTEGER NOT NULL DEFAULT 30 CHECK (reading_days BETWEEN 1 AND 365),
    added INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS genres (
    name TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS borrows (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    started_at INTEGER NOT NULL,
    end_at INTEGER NOT NULL,
    last_page INTEGER NOT NULL DEFAULT 1,
    progress INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user_id, book_id)
  );
  CREATE TABLE IF NOT EXISTS quizzes (
    book_id TEXT PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
    pass_mark INTEGER NOT NULL DEFAULT 70,
    time_limit INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3
  );
  CREATE TABLE IF NOT EXISTS quiz_questions (
    id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option INTEGER NOT NULL CHECK (correct_option BETWEEN 0 AND 3),
    position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    passed INTEGER NOT NULL DEFAULT 0,
    attempted_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS finished_books (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    finished_at INTEGER NOT NULL,
    PRIMARY KEY(user_id, book_id)
  );
  CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT REFERENCES books(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    days INTEGER NOT NULL CHECK (days BETWEEN 1 AND 30),
    at INTEGER NOT NULL,
    pickup_expires_at INTEGER NOT NULL,
    return_by INTEGER,
    status TEXT NOT NULL CHECK (status IN ('reserved', 'taken', 'returned', 'expired', 'cancelled')),
    returned_at INTEGER,
    picked_up_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS waiting_queue (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    joined_at INTEGER NOT NULL,
    UNIQUE(user_id, book_id)
  );
  CREATE TABLE IF NOT EXISTS marathons (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    prize_text TEXT NOT NULL DEFAULT '',
    duration_days INTEGER NOT NULL DEFAULT 10,
    status TEXT NOT NULL DEFAULT 'coming' CHECK (status IN ('coming', 'running', 'stopped')),
    start_at INTEGER,
    end_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS marathon_books (
    marathon_id TEXT NOT NULL REFERENCES marathons(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 5),
    PRIMARY KEY(marathon_id, book_id),
    UNIQUE(marathon_id, position)
  );
  CREATE TABLE IF NOT EXISTS marathon_participants (
    marathon_id TEXT NOT NULL REFERENCES marathons(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at INTEGER NOT NULL,
    prize_given INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(marathon_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    book_id TEXT REFERENCES books(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    days INTEGER NOT NULL CHECK (days BETWEEN 1 AND 30),
    at INTEGER NOT NULL,
    return_by INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'taken', 'returned')),
    returned_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('student', 'admin')),
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, at DESC);
  CREATE INDEX IF NOT EXISTS orders_status_due_idx ON orders(status, return_by);
  CREATE INDEX IF NOT EXISTS orders_book_idx ON orders(book_id, status);
  CREATE INDEX IF NOT EXISTS books_category_idx ON books(category, title);
  CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
`);

const bookColumns = db.prepare("PRAGMA table_info(books)").all().map((column) => column.name);
for (const [column, definition] of [
  ["description", "TEXT NOT NULL DEFAULT ''"],
  ["marathon", "INTEGER NOT NULL DEFAULT 0 CHECK (marathon IN (0, 1))"],
  ["reading_days", "INTEGER NOT NULL DEFAULT 30 CHECK (reading_days BETWEEN 1 AND 365)"],
  ["pdf_url", "TEXT"],
  ["text_url", "TEXT"],
  ["page_count", "INTEGER NOT NULL DEFAULT 0"],
]) {
  if (!bookColumns.includes(column)) db.exec(`ALTER TABLE books ADD COLUMN ${column} ${definition}`);
}

function importLegacyJson() {
  const migration = db.prepare("SELECT name FROM schema_migrations WHERE name = ?").get("legacy-json-v1");
  if (migration || !fs.existsSync(LEGACY_FILE)) return;
  const legacy = JSON.parse(fs.readFileSync(LEGACY_FILE, "utf8"));
  const users = Array.isArray(legacy.users) ? legacy.users : [];
  const books = Array.isArray(legacy.books) ? legacy.books : [];
  const orders = Array.isArray(legacy.orders) ? legacy.orders : [];
  const sessions = Array.isArray(legacy.sessions) ? legacy.sessions : [];
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, phone, grade, password_hash, created_at)
    VALUES (@id, @name, @phone, @grade, @password_hash, @created_at)
  `);
  const insertBook = db.prepare(`
    INSERT OR IGNORE INTO books (id, title, author, category, copies, available, cover_url, audio_url, added)
    VALUES (@id, @title, @author, @category, @copies, @available, @cover_url, @audio_url, @added)
  `);
  const insertOrder = db.prepare(`
    INSERT OR IGNORE INTO orders (id, user_id, book_id, title, name, phone, days, at, return_by, status, returned_at)
    VALUES (@id, @user_id, @book_id, @title, @name, @phone, @days, @at, @return_by, @status, @returned_at)
  `);
  const insertSession = db.prepare(`
    INSERT OR IGNORE INTO sessions (token_hash, user_id, role, expires_at)
    VALUES (@token_hash, @user_id, @role, @expires_at)
  `);
  const markMigration = db.prepare("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)");
  db.transaction(() => {
    for (const user of users) {
      if (!user.id || !user.phone || !user.passwordHash) continue;
      insertUser.run({
        id: String(user.id), name: String(user.name || "Reader").slice(0, 60), phone: String(user.phone).slice(0, 20),
        grade: String(user.grade || "").slice(0, 20), password_hash: user.passwordHash, created_at: Number(user.createdAt) || Date.now(),
      });
    }
    for (const book of books) {
      if (!book.id || !book.title) continue;
      const copies = Math.max(0, Math.min(10000, Math.trunc(Number(book.copies) || 1)));
      insertBook.run({
        id: String(book.id), title: String(book.title).slice(0, 120), author: String(book.author || "Unknown").slice(0, 80),
        category: String(book.category || "Boshqa").slice(0, 50), copies, available: copies,
        cover_url: book.coverUrl || null, audio_url: book.audioUrl || null, added: Number(book.added) || Date.now(),
      });
    }
    for (const order of orders) {
      const id = String(order.id || "");
      const bookId = order.bookId && db.prepare("SELECT id FROM books WHERE id = ?").get(String(order.bookId)) ? String(order.bookId) : null;
      const userId = order.userId && db.prepare("SELECT id FROM users WHERE id = ?").get(String(order.userId)) ? String(order.userId) : null;
      const days = Math.max(1, Math.min(30, Math.trunc(Number(order.days) || 1)));
      const at = Number(order.at) || Date.now();
      const status = ["new", "taken", "returned"].includes(order.status) ? order.status : "new";
      if (!id || !order.title || !order.name || !order.phone) continue;
      insertOrder.run({
        id, user_id: userId, book_id: bookId, title: String(order.title).slice(0, 120),
        name: String(order.name).slice(0, 60), phone: String(order.phone).slice(0, 20),
        days, at, return_by: Number(order.returnBy) || at + days * 864e5, status, returned_at: Number(order.returnedAt) || null,
      });
    }
    db.prepare(`
      UPDATE books SET available = MAX(0, copies - (
        SELECT COUNT(*) FROM orders WHERE orders.book_id = books.id AND orders.status != 'returned'
      ))
    `).run();
    for (const pair of sessions) {
      if (!Array.isArray(pair) || pair.length !== 2 || !pair[0] || !pair[1]) continue;
      const [tokenHash, session] = pair;
      if (!/^[\da-f]{64}$/i.test(tokenHash) || !["student", "admin"].includes(session.role) || Number(session.expiresAt) <= Date.now()) continue;
      insertSession.run({
        token_hash: tokenHash,
        user_id: session.userId || null,
        role: session.role,
        expires_at: Number(session.expiresAt),
      });
    }
    markMigration.run("legacy-json-v1", Date.now());
  })();
  console.log("Imported existing data/db.json into SQLite.");
}
importLegacyJson();

function toBook(row) {
  return {
    id: row.id, title: row.title, author: row.author, category: row.category,
    copies: row.copies, available: row.available, coverUrl: row.cover_url, audioUrl: row.audio_url, added: row.added,
    description: row.description || "", marathon: Boolean(row.marathon), readingDays: Number(row.reading_days || 30),
    pdfUrl: row.pdf_url || null, textUrl: row.text_url || null, pageCount: Number(row.page_count || 0),
  };
}
function toOrder(row) {
  return {
    id: row.id, userId: row.user_id, bookId: row.book_id, title: row.title, name: row.name,
    phone: row.phone, days: row.days, at: row.at, returnBy: row.return_by, status: row.status, returnedAt: row.returned_at,
  };
}
function toUser(row) {
  return { id: row.id, name: row.name, phone: row.phone, grade: row.grade, passwordHash: row.password_hash, createdAt: row.created_at };
}
function publicName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Kitobxon";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}
function listBooks({ search = "", category = "", audioOnly = false, limit = 0, offset = 0 } = {}) {
  const filters = [];
  const params = {};
  if (search) { filters.push("(title LIKE @search OR author LIKE @search)"); params.search = `%${search}%`; }
  if (category) { filters.push("category = @category"); params.category = category; }
  if (audioOnly) filters.push("audio_url IS NOT NULL");
  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const total = db.prepare(`SELECT COUNT(*) AS count FROM books ${where}`).get(params).count;
  const rows = limit
    ? db.prepare(`SELECT * FROM books ${where} ORDER BY added DESC, title LIMIT @limit OFFSET @offset`).all({ ...params, limit, offset })
    : db.prepare(`SELECT * FROM books ${where} ORDER BY added DESC, title`).all(params);
  return { books: rows.map(toBook), total };
}
function listOrders({ search = "" } = {}) {
  if (!search) return db.prepare("SELECT * FROM orders ORDER BY at DESC").all().map(toOrder);
  return db.prepare(`
    SELECT * FROM orders WHERE name LIKE @search OR phone LIKE @search OR title LIKE @search ORDER BY at DESC
  `).all({ search: `%${search}%` }).map(toOrder);
}
function listStudents() {
  return db.prepare(`
    SELECT users.id, users.name, users.phone, users.grade, users.created_at,
      COUNT(orders.id) AS order_count,
      SUM(CASE WHEN orders.status != 'returned' THEN 1 ELSE 0 END) AS active_orders
    FROM users LEFT JOIN orders ON orders.user_id = users.id
    GROUP BY users.id ORDER BY users.created_at DESC
  `).all().map((row) => ({
    id: row.id, name: row.name, phone: row.phone, grade: row.grade,
    createdAt: row.created_at, orderCount: row.order_count, activeOrders: row.active_orders || 0,
  }));
}
function listCategories() {
  const rows = db.prepare("SELECT name FROM genres UNION SELECT DISTINCT category AS name FROM books ORDER BY name").all();
  return rows.map((row) => row.name).filter(Boolean);
}
function weeklyStats() {
  const start = Date.now() - 6 * 864e5;
  const ordersByDay = db.prepare(`
    SELECT CAST((at - @start) / 86400000 AS INTEGER) AS day, COUNT(*) AS count
    FROM orders WHERE at >= @start GROUP BY day ORDER BY day
  `).all({ start });
  const counts = Array(7).fill(0);
  for (const item of ordersByDay) if (item.day >= 0 && item.day < 7) counts[item.day] = item.count;
  return counts;
}
const store = {
  db,
  userByPhone: (phone) => { const row = db.prepare("SELECT * FROM users WHERE phone = ?").get(phone); return row ? toUser(row) : null; },
  userById: (id) => { const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id); return row ? toUser(row) : null; },
  createUser: (user) => {
    db.prepare("INSERT INTO users (id, name, phone, grade, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(user.id, user.name, user.phone, user.grade, user.passwordHash, user.createdAt);
  },
  listBooks,
  allBooks: () => listBooks().books,
  categories: listCategories,
  getBook: (id) => { const row = db.prepare("SELECT * FROM books WHERE id = ?").get(id); return row ? toBook(row) : null; },
  createBook: (book) => {
    db.prepare("INSERT OR IGNORE INTO genres (name, created_at) VALUES (?, ?)").run(book.category, Date.now());
    db.prepare(`
      INSERT INTO books (id, title, author, category, copies, available, cover_url, audio_url, pdf_url, text_url, page_count, description, marathon, reading_days, added)
      VALUES (@id, @title, @author, @category, @copies, @available, @cover_url, @audio_url, @pdf_url, @text_url, @page_count, @description, @marathon, @reading_days, @added)
    `).run({ ...book, cover_url: book.coverUrl, audio_url: book.audioUrl, pdf_url: book.pdfUrl || null, text_url: book.textUrl || null, page_count: book.pageCount || 0, description: book.description || "", marathon: book.marathon ? 1 : 0, reading_days: book.readingDays || 30 });
    return store.getBook(book.id);
  },
  updateBook: (book) => {
    db.prepare("INSERT OR IGNORE INTO genres (name, created_at) VALUES (?, ?)").run(book.category, Date.now());
    db.prepare(`
      UPDATE books SET title=@title, author=@author, category=@category, copies=@copies,
        available=@available, cover_url=@cover_url, audio_url=@audio_url,
        pdf_url=@pdf_url, text_url=@text_url, page_count=@page_count, description=@description, marathon=@marathon, reading_days=@reading_days WHERE id=@id
    `).run({ ...book, cover_url: book.coverUrl, audio_url: book.audioUrl, pdf_url: book.pdfUrl || null, text_url: book.textUrl || null, page_count: book.pageCount || 0, description: book.description || "", marathon: book.marathon ? 1 : 0, reading_days: book.readingDays || 30 });
    return store.getBook(book.id);
  },
  deleteBook: (id) => db.transaction(() => {
    const book = db.prepare("SELECT * FROM books WHERE id = ?").get(id);
    if (!book) return null;
    db.prepare("UPDATE orders SET book_id = NULL WHERE book_id = ?").run(id);
    db.prepare("DELETE FROM books WHERE id = ?").run(id);
    return toBook(book);
  })(),
  createOrder: (order) => db.transaction(() => {
    const changed = db.prepare("UPDATE books SET available = available - 1 WHERE id = ? AND available > 0").run(order.bookId);
    if (changed.changes !== 1) return null;
    db.prepare(`
      INSERT INTO orders (id, user_id, book_id, title, name, phone, days, at, return_by, status)
      VALUES (@id, @user_id, @book_id, @title, @name, @phone, @days, @at, @return_by, @status)
    `).run({ ...order, user_id: order.userId, book_id: order.bookId, return_by: order.returnBy });
    return store.getOrder(order.id);
  })(),
  getOrder: (id) => { const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(id); return row ? toOrder(row) : null; },
  listOrders,
  ordersForUser: (userId) => db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY at DESC").all(userId).map(toOrder),
  updateOrderStatus: (id, status, returnedAt = null) => db.transaction(() => {
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
    if (!order) return null;
    if (order.status === "returned") return toOrder(order);
    db.prepare("UPDATE orders SET status = ?, returned_at = ? WHERE id = ?").run(status, returnedAt, id);
    if (status === "returned" && order.book_id) {
      db.prepare("UPDATE books SET available = MIN(copies, available + 1) WHERE id = ?").run(order.book_id);
    }
    return store.getOrder(id);
  })(),
  deleteOrder: (id) => db.transaction(() => {
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
    if (!order) return false;
    if (order.status !== "returned" && order.book_id) db.prepare("UPDATE books SET available = MIN(copies, available + 1) WHERE id = ?").run(order.book_id);
    db.prepare("DELETE FROM orders WHERE id = ?").run(id);
    return true;
  })(),
  listStudents,
  dashboardStats: () => {
    const row = db.prepare(`
      SELECT (SELECT COUNT(*) FROM books) AS total_books,
        (SELECT COUNT(*) FROM orders WHERE status != 'returned') AS active_orders,
        (SELECT COUNT(*) FROM orders WHERE status != 'returned' AND return_by < ?) AS overdue,
        (SELECT COUNT(*) FROM users) AS students,
        (SELECT COUNT(*) FROM marathon_participants) AS marathon_participants
    `).get(Date.now());
    return { totalBooks: row.total_books, activeOrders: row.active_orders, overdue: row.overdue, students: row.students, marathonParticipants: row.marathon_participants, weeklyOrders: weeklyStats() };
  },
  createReservation: (reservation, holdDays) => db.transaction(() => {
    const changed = db.prepare("UPDATE books SET available=available-1 WHERE id=? AND available>0").run(reservation.bookId);
    if (changed.changes !== 1) {
      db.prepare("INSERT OR IGNORE INTO waiting_queue (id, user_id, book_id, joined_at) VALUES (?, ?, ?, ?)").run(reservation.id + "-queue", reservation.userId, reservation.bookId, reservation.at);
      return { queued: true };
    }
    db.prepare(`
      INSERT INTO reservations (id, user_id, book_id, title, name, phone, days, at, pickup_expires_at, return_by, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'reserved')
    `).run(reservation.id, reservation.userId, reservation.bookId, reservation.title, reservation.name, reservation.phone, reservation.days, reservation.at, reservation.at + holdDays * 864e5);
    return { queued: false, reservation: db.prepare("SELECT * FROM reservations WHERE id=?").get(reservation.id) };
  })(),
  listReservations: () => db.prepare("SELECT * FROM reservations ORDER BY at DESC").all(),
  reservationsForUser: (userId) => db.prepare("SELECT * FROM reservations WHERE user_id=? ORDER BY at DESC").all(userId),
  updateReservationStatus: (id, status, now = Date.now()) => db.transaction(() => {
    const reservation = db.prepare("SELECT * FROM reservations WHERE id=?").get(id);
    if (!reservation) return null;
    if (status === "taken" && reservation.status === "reserved") {
      db.prepare("UPDATE reservations SET status='taken', picked_up_at=?, return_by=? WHERE id=?").run(now, now + reservation.days * 864e5, id);
    } else if (status === "returned" && reservation.status === "taken") {
      db.prepare("UPDATE reservations SET status='returned', returned_at=? WHERE id=?").run(now, id);
      if (reservation.book_id) db.prepare("UPDATE books SET available=MIN(copies, available+1) WHERE id=?").run(reservation.book_id);
    } else if (status === "cancelled" && ["reserved", "taken"].includes(reservation.status)) {
      db.prepare("UPDATE reservations SET status='cancelled', returned_at=? WHERE id=?").run(now, id);
      if (reservation.book_id) db.prepare("UPDATE books SET available=MIN(copies, available+1) WHERE id=?").run(reservation.book_id);
    } else {
      return reservation;
    }
    return db.prepare("SELECT * FROM reservations WHERE id=?").get(id);
  })(),
  expireReservations: (now = Date.now()) => db.transaction(() => {
    const expired = db.prepare("SELECT * FROM reservations WHERE status='reserved' AND pickup_expires_at<=?").all(now);
    const update = db.prepare("UPDATE reservations SET status='expired' WHERE id=?");
    const restore = db.prepare("UPDATE books SET available=MIN(copies, available+1) WHERE id=?");
    expired.forEach((reservation) => { update.run(reservation.id); if (reservation.book_id) restore.run(reservation.book_id); });
    return expired.length;
  })(),
  saveMarathon: (marathon) => db.transaction(() => {
    db.prepare(`
      INSERT INTO marathons (id, title, description, prize_text, duration_days, status)
      VALUES (?, ?, ?, ?, ?, 'coming')
      ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description,
        prize_text=excluded.prize_text, duration_days=excluded.duration_days,
        status='coming', start_at=NULL, end_at=NULL
    `).run(marathon.id, marathon.title, marathon.description, marathon.prizeText, marathon.durationDays);
    db.prepare("DELETE FROM marathon_books WHERE marathon_id=?").run(marathon.id);
    marathon.bookIds.forEach((bookId, index) => db.prepare(`
      INSERT INTO marathon_books (marathon_id, book_id, position) VALUES (?, ?, ?)
    `).run(marathon.id, bookId, index + 1));
  })(),
  getMarathon: (id) => {
    const row = id ? db.prepare("SELECT * FROM marathons WHERE id=?").get(id) : db.prepare("SELECT * FROM marathons ORDER BY rowid DESC LIMIT 1").get();
    if (!row) return null;
    const books = db.prepare(`
      SELECT books.* FROM marathon_books JOIN books ON books.id=marathon_books.book_id
      WHERE marathon_id=? ORDER BY position
    `).all(row.id).map(toBook);
    return { id: row.id, title: row.title, description: row.description, prizeText: row.prize_text, durationDays: row.duration_days, status: row.status, startAt: row.start_at, endAt: row.end_at, books };
  },
  startMarathon: (id, now) => {
    const marathon = db.prepare("SELECT duration_days FROM marathons WHERE id=?").get(id);
    if (!marathon) return null;
    db.prepare("UPDATE marathons SET status='running', start_at=?, end_at=? WHERE id=?").run(now, now + marathon.duration_days * 864e5, id);
    return store.getMarathon(id);
  },
  stopMarathon: (id) => { db.prepare("UPDATE marathons SET status='stopped' WHERE id=?").run(id); return store.getMarathon(id); },
  resetMarathon: (id) => db.transaction(() => {
    db.prepare("DELETE FROM marathon_participants WHERE marathon_id=?").run(id);
    db.prepare("UPDATE marathons SET status='coming', start_at=NULL, end_at=NULL WHERE id=?").run(id);
    return store.getMarathon(id);
  })(),
  joinMarathon: (marathonId, userId, now) => db.prepare(`
    INSERT OR IGNORE INTO marathon_participants (marathon_id, user_id, joined_at) VALUES (?, ?, ?)
  `).run(marathonId, userId, now),
  marathonParticipant: (marathonId, userId) => db.prepare("SELECT * FROM marathon_participants WHERE marathon_id=? AND user_id=?").get(marathonId, userId),
  marathonProgress: (marathonId, userId) => {
    const marathon = store.getMarathon(marathonId);
    if (!marathon) return null;
    const participant = store.marathonParticipant(marathonId, userId);
    const completed = participant ? db.prepare(`
      SELECT COUNT(*) AS count FROM finished_books
      WHERE user_id=? AND book_id IN (SELECT book_id FROM marathon_books WHERE marathon_id=?)
        AND finished_at>=? AND finished_at<=?
    `).get(userId, marathonId, marathon.startAt || 0, marathon.endAt || Number.MAX_SAFE_INTEGER).count : 0;
    return { participant: Boolean(participant), completed: Number(completed), total: 5, prizeGiven: participant?.prize_given ? true : false };
  },
  overallRanking: (period = "all") => {
    const monthStart = Date.now() - 30 * 864e5;
    const rows = period === "month"
      ? db.prepare(`
          SELECT users.id, users.name, users.grade, COUNT(finished_books.book_id) AS finished_count,
            MAX(finished_books.finished_at) AS last_finished
          FROM finished_books JOIN users ON users.id=finished_books.user_id
          WHERE finished_books.finished_at>=? GROUP BY users.id ORDER BY finished_count DESC, last_finished ASC
        `).all(monthStart)
      : db.prepare(`
          SELECT users.id, users.name, users.grade, COUNT(finished_books.book_id) AS finished_count,
            MAX(finished_books.finished_at) AS last_finished
          FROM finished_books JOIN users ON users.id=finished_books.user_id
          GROUP BY users.id ORDER BY finished_count DESC, last_finished ASC
        `).all();
    return rows.map((row) => ({
      id: row.id, name: publicName(row.name), grade: row.grade || "", finishedCount: row.finished_count, lastFinished: row.last_finished,
    }));
  },
  marathonRanking: (marathonId) => {
    const marathon = store.getMarathon(marathonId);
    if (!marathon) return [];
    const rows = db.prepare(`
      SELECT users.id, users.name, users.grade, COUNT(finished_books.book_id) AS finished_count,
        MAX(finished_books.finished_at) AS finish_time
      FROM marathon_participants
      JOIN users ON users.id=marathon_participants.user_id
      LEFT JOIN finished_books ON finished_books.user_id=users.id
        AND finished_books.book_id IN (SELECT book_id FROM marathon_books WHERE marathon_id=?)
        AND finished_books.finished_at>=? AND finished_books.finished_at<=?
      WHERE marathon_participants.marathon_id=? GROUP BY users.id
      HAVING finished_count>=5
      ORDER BY finish_time ASC
    `).all(marathonId, marathon.startAt || 0, marathon.endAt || Number.MAX_SAFE_INTEGER, marathonId);
    return rows.map((row) => ({ id: row.id, name: publicName(row.name), grade: row.grade || "", finishedCount: row.finished_count, finishTime: row.finish_time }));
  },
  saveQuiz: (bookId, config, questions) => db.transaction(() => {
    db.prepare(`
      INSERT INTO quizzes (book_id, pass_mark, time_limit, max_attempts)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(book_id) DO UPDATE SET pass_mark=excluded.pass_mark,
        time_limit=excluded.time_limit, max_attempts=excluded.max_attempts
    `).run(bookId, config.passMark, config.timeLimit, config.maxAttempts);
    db.prepare("DELETE FROM quiz_questions WHERE book_id=?").run(bookId);
    const insert = db.prepare(`
      INSERT INTO quiz_questions (id, book_id, question, option_a, option_b, option_c, option_d, correct_option, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    questions.forEach((item, index) => insert.run(`${bookId}-${index + 1}`, bookId, item.question, item.options[0], item.options[1], item.options[2], item.options[3], item.correct, index + 1));
  })(),
  quizConfig: (bookId) => {
    const row = db.prepare("SELECT * FROM quizzes WHERE book_id=?").get(bookId);
    return row ? { bookId: row.book_id, passMark: row.pass_mark, timeLimit: row.time_limit, maxAttempts: row.max_attempts } : null;
  },
  quizQuestions: (bookId) => db.prepare("SELECT * FROM quiz_questions WHERE book_id=? ORDER BY position").all(bookId).map((row) => ({
    id: row.id, question: row.question, options: [row.option_a, row.option_b, row.option_c, row.option_d], correct: row.correct_option, position: row.position,
  })),
  quizAttemptCount: (userId, bookId) => db.prepare("SELECT COUNT(*) AS count FROM quiz_attempts WHERE user_id=? AND book_id=?").get(userId, bookId).count,
  recordQuizAttempt: (attempt) => db.prepare(`
    INSERT INTO quiz_attempts (id, user_id, book_id, score, passed, attempted_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(attempt.id, attempt.userId, attempt.bookId, attempt.score, attempt.passed ? 1 : 0, attempt.attemptedAt),
  markFinished: (userId, bookId, finishedAt) => db.prepare(`
    INSERT OR IGNORE INTO finished_books (user_id, book_id, finished_at) VALUES (?, ?, ?)
  `).run(userId, bookId, finishedAt),
  startBorrow: (borrow) => {
    db.prepare(`
      INSERT INTO borrows (id, user_id, book_id, started_at, end_at, last_page, progress)
      VALUES (?, ?, ?, ?, ?, 1, 0)
      ON CONFLICT(user_id, book_id) DO UPDATE SET
        started_at=excluded.started_at, end_at=excluded.end_at
        WHERE borrows.end_at <= excluded.started_at
    `).run(borrow.id, borrow.userId, borrow.bookId, borrow.startedAt, borrow.endAt);
    return db.prepare("SELECT * FROM borrows WHERE user_id=? AND book_id=?").get(borrow.userId, borrow.bookId);
  },
  activeBorrow: (userId, bookId, now = Date.now()) => {
    const row = db.prepare("SELECT * FROM borrows WHERE user_id=? AND book_id=? AND end_at>?").get(userId, bookId, now);
    return row ? { id: row.id, userId: row.user_id, bookId: row.book_id, startedAt: row.started_at, endAt: row.end_at, lastPage: row.last_page, progress: row.progress } : null;
  },
  saveBorrowProgress: (userId, bookId, lastPage, progress) => db.prepare(`
    UPDATE borrows SET last_page=?, progress=? WHERE user_id=? AND book_id=? AND end_at>?
  `).run(lastPage, progress, userId, bookId, Date.now()),
  saveSession: (tokenHash, session) => db.prepare("INSERT OR REPLACE INTO sessions (token_hash, user_id, role, expires_at) VALUES (?, ?, ?, ?)").run(tokenHash, session.userId || null, session.role, session.expiresAt),
  getSession: (tokenHash) => db.prepare("SELECT * FROM sessions WHERE token_hash = ?").get(tokenHash),
  deleteSession: (tokenHash) => db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash),
  removeExpiredSessions: (now = Date.now()) => db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now),
  close: () => db.close(),
};

module.exports = store;
}
