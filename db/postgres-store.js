const { Pool } = require("pg");

const connectionString =
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.SUPABASE_DB_URL;
const pool = new Pool({ connectionString, max: 3, connectionTimeoutMillis: 10000 });

const schema = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    grade TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at BIGINT NOT NULL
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
    marathon BOOLEAN NOT NULL DEFAULT FALSE,
    reading_days INTEGER NOT NULL DEFAULT 30 CHECK (reading_days BETWEEN 1 AND 365),
    added BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS genres (
    name TEXT PRIMARY KEY,
    created_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS borrows (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    started_at BIGINT NOT NULL,
    end_at BIGINT NOT NULL,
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
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    attempted_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS finished_books (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    finished_at BIGINT NOT NULL,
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
    "at" BIGINT NOT NULL,
    pickup_expires_at BIGINT NOT NULL,
    return_by BIGINT,
    status TEXT NOT NULL CHECK (status IN ('reserved', 'taken', 'returned', 'expired', 'cancelled')),
    returned_at BIGINT,
    picked_up_at BIGINT
  );
  CREATE TABLE IF NOT EXISTS waiting_queue (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    joined_at BIGINT NOT NULL,
    UNIQUE(user_id, book_id)
  );
  CREATE TABLE IF NOT EXISTS marathons (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    prize_text TEXT NOT NULL DEFAULT '',
    duration_days INTEGER NOT NULL DEFAULT 10,
    status TEXT NOT NULL DEFAULT 'coming' CHECK (status IN ('coming', 'running', 'stopped')),
    start_at BIGINT,
    end_at BIGINT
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
    joined_at BIGINT NOT NULL,
    prize_given BOOLEAN NOT NULL DEFAULT FALSE,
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
    "at" BIGINT NOT NULL,
    return_by BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'taken', 'returned')),
    returned_at BIGINT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('student', 'admin')),
    expires_at BIGINT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, "at" DESC);
  CREATE INDEX IF NOT EXISTS orders_status_due_idx ON orders(status, return_by);
  CREATE INDEX IF NOT EXISTS orders_book_idx ON orders(book_id, status);
  CREATE INDEX IF NOT EXISTS books_category_idx ON books(category, title);
  CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
  ALTER TABLE books ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
  ALTER TABLE books ADD COLUMN IF NOT EXISTS marathon BOOLEAN NOT NULL DEFAULT FALSE;
  ALTER TABLE books ADD COLUMN IF NOT EXISTS reading_days INTEGER NOT NULL DEFAULT 30;
  ALTER TABLE books ADD COLUMN IF NOT EXISTS pdf_url TEXT;
  ALTER TABLE books ADD COLUMN IF NOT EXISTS text_url TEXT;
  ALTER TABLE books ADD COLUMN IF NOT EXISTS page_count INTEGER NOT NULL DEFAULT 0;
  DO $$ BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'books_reading_days_check'
    ) THEN
      ALTER TABLE books ADD CONSTRAINT books_reading_days_check CHECK (reading_days BETWEEN 1 AND 365);
    END IF;
  END $$;
`;

let schemaPromise;
function ensureSchema() {
  if (!connectionString) return Promise.reject(new Error("Set POSTGRES_URL or DATABASE_URL to connect Vercel to PostgreSQL"));
  if (!schemaPromise) {
    schemaPromise = pool.query(schema).catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

async function query(text, values) {
  await ensureSchema();
  return pool.query(text, values);
}

async function transaction(callback) {
  await ensureSchema();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); }
    catch (rollbackError) { console.error("PostgreSQL rollback failed:", rollbackError.message); }
    throw error;
  } finally {
    client.release();
  }
}

function toBook(row) {
  if (!row) return null;
  return {
    id: row.id, title: row.title, author: row.author, category: row.category,
    copies: Number(row.copies), available: Number(row.available),
    coverUrl: row.cover_url, audioUrl: row.audio_url, added: Number(row.added),
    description: row.description || "", marathon: Boolean(row.marathon), readingDays: Number(row.reading_days || 30),
    pdfUrl: row.pdf_url || null, textUrl: row.text_url || null, pageCount: Number(row.page_count || 0),
  };
}
function toOrder(row) {
  if (!row) return null;
  return {
    id: row.id, userId: row.user_id, bookId: row.book_id, title: row.title,
    name: row.name, phone: row.phone, days: Number(row.days), at: Number(row.at),
    returnBy: Number(row.return_by), status: row.status,
    returnedAt: row.returned_at === null ? null : Number(row.returned_at),
  };
}
function toUser(row) {
  if (!row) return null;
  return {
    id: row.id, name: row.name, phone: row.phone, grade: row.grade,
    passwordHash: row.password_hash, createdAt: Number(row.created_at),
  };
}
function toReservation(row) {
  if (!row) return null;
  return {
    id: row.id, userId: row.user_id, bookId: row.book_id, title: row.title,
    name: row.name, phone: row.phone, days: Number(row.days), at: Number(row.at),
    pickupExpiresAt: Number(row.pickup_expires_at),
    returnBy: row.return_by === null ? null : Number(row.return_by),
    status: row.status, returnedAt: row.returned_at === null ? null : Number(row.returned_at),
    pickedUpAt: row.picked_up_at === null ? null : Number(row.picked_up_at),
  };
}
function publicName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Kitobxon";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

async function listBooks({ search = "", category = "", audioOnly = false, limit = 0, offset = 0 } = {}) {
  const conditions = [];
  const values = [];
  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(title ILIKE $${values.length} OR author ILIKE $${values.length})`);
  }
  if (category) {
    values.push(category);
    conditions.push(`category = $${values.length}`);
  }
  if (audioOnly) conditions.push("audio_url IS NOT NULL");
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const count = await query(`SELECT COUNT(*) AS count FROM books ${where}`, values);
  let rows;
  if (limit) {
    const pageValues = [...values, limit, offset];
    rows = await query(
      `SELECT * FROM books ${where} ORDER BY added DESC, title LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`,
      pageValues,
    );
  } else {
    rows = await query(`SELECT * FROM books ${where} ORDER BY added DESC, title`, values);
  }
  return { books: rows.rows.map(toBook), total: Number(count.rows[0].count) };
}

async function listOrders({ search = "" } = {}) {
  const result = search
    ? await query(
      `SELECT * FROM orders WHERE name ILIKE $1 OR phone ILIKE $1 OR title ILIKE $1 ORDER BY "at" DESC`,
      [`%${search}%`],
    )
    : await query('SELECT * FROM orders ORDER BY "at" DESC');
  return result.rows.map(toOrder);
}

const store = {
  configured: true,
  init: ensureSchema,
  userByPhone: async (phone) => {
    const result = await query("SELECT * FROM users WHERE phone = $1", [phone]);
    return toUser(result.rows[0]);
  },
  userById: async (id) => {
    const result = await query("SELECT * FROM users WHERE id = $1", [id]);
    return toUser(result.rows[0]);
  },
  createUser: async (user) => {
    await query(
      "INSERT INTO users (id, name, phone, grade, password_hash, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
      [user.id, user.name, user.phone, user.grade, user.passwordHash, user.createdAt],
    );
  },
  listBooks,
  allBooks: async () => (await listBooks()).books,
  categories: async () => {
    const result = await query("SELECT name FROM genres UNION SELECT DISTINCT category AS name FROM books ORDER BY name");
    return result.rows.map((row) => row.name);
  },
  getBook: async (id) => {
    const result = await query("SELECT * FROM books WHERE id = $1", [id]);
    return toBook(result.rows[0]);
  },
  createBook: async (book) => {
    await query("INSERT INTO genres (name, created_at) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING", [book.category, Date.now()]);
    await query(`
      INSERT INTO books (id, title, author, category, copies, available, cover_url, audio_url, pdf_url, text_url, page_count, description, marathon, reading_days, added)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    `, [book.id, book.title, book.author, book.category, book.copies, book.available, book.coverUrl, book.audioUrl, book.pdfUrl || null, book.textUrl || null, book.pageCount || 0, book.description || "", book.marathon ? true : false, book.readingDays || 30, book.added]);
    return store.getBook(book.id);
  },
  updateBook: async (book) => {
    await query("INSERT INTO genres (name, created_at) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING", [book.category, Date.now()]);
    await query(`
      UPDATE books SET title=$1, author=$2, category=$3, copies=$4, available=$5,
        cover_url=$6, audio_url=$7, pdf_url=$8, text_url=$9, page_count=$10, description=$11, marathon=$12, reading_days=$13 WHERE id=$14
    `, [book.title, book.author, book.category, book.copies, book.available, book.coverUrl, book.audioUrl, book.pdfUrl || null, book.textUrl || null, book.pageCount || 0, book.description || "", book.marathon ? true : false, book.readingDays || 30, book.id]);
    return store.getBook(book.id);
  },
  deleteBook: (id) => transaction(async (client) => {
    const result = await client.query("SELECT * FROM books WHERE id = $1", [id]);
    const book = result.rows[0];
    if (!book) return null;
    await client.query("DELETE FROM books WHERE id = $1", [id]);
    return toBook(book);
  }),
  createOrder: (order) => transaction(async (client) => {
    const updated = await client.query(
      "UPDATE books SET available = available - 1 WHERE id = $1 AND available > 0 RETURNING id",
      [order.bookId],
    );
    if (updated.rowCount !== 1) return null;
    await client.query(`
      INSERT INTO orders (id, user_id, book_id, title, name, phone, days, "at", return_by, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `, [order.id, order.userId, order.bookId, order.title, order.name, order.phone, order.days, order.at, order.returnBy, order.status]);
    const result = await client.query("SELECT * FROM orders WHERE id = $1", [order.id]);
    return toOrder(result.rows[0]);
  }),
  getOrder: async (id) => {
    const result = await query("SELECT * FROM orders WHERE id = $1", [id]);
    return toOrder(result.rows[0]);
  },
  listOrders,
  ordersForUser: async (userId) => {
    const result = await query('SELECT * FROM orders WHERE user_id = $1 ORDER BY "at" DESC', [userId]);
    return result.rows.map(toOrder);
  },
  updateOrderStatus: (id, status, returnedAt = null) => transaction(async (client) => {
    const selected = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [id]);
    const order = selected.rows[0];
    if (!order) return null;
    if (order.status === "returned") return toOrder(order);
    await client.query("UPDATE orders SET status = $1, returned_at = $2 WHERE id = $3", [status, returnedAt, id]);
    if (status === "returned" && order.book_id) {
      await client.query("UPDATE books SET available = LEAST(copies, available + 1) WHERE id = $1", [order.book_id]);
    }
    const updated = await client.query("SELECT * FROM orders WHERE id = $1", [id]);
    return toOrder(updated.rows[0]);
  }),
  deleteOrder: (id) => transaction(async (client) => {
    const selected = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [id]);
    const order = selected.rows[0];
    if (!order) return false;
    if (order.status !== "returned" && order.book_id) {
      await client.query("UPDATE books SET available = LEAST(copies, available + 1) WHERE id = $1", [order.book_id]);
    }
    await client.query("DELETE FROM orders WHERE id = $1", [id]);
    return true;
  }),
  listStudents: async () => {
    const result = await query(`
      SELECT users.id, users.name, users.phone, users.grade, users.created_at,
        COUNT(orders.id)::int AS order_count,
        SUM(CASE WHEN orders.status != 'returned' THEN 1 ELSE 0 END)::int AS active_orders
      FROM users LEFT JOIN orders ON orders.user_id = users.id
      GROUP BY users.id ORDER BY users.created_at DESC
    `);
    return result.rows.map((row) => ({
      id: row.id, name: row.name, phone: row.phone, grade: row.grade,
      createdAt: Number(row.created_at), orderCount: row.order_count,
      activeOrders: row.active_orders || 0,
    }));
  },
  dashboardStats: async () => {
    const [stats, weekly] = await Promise.all([
      query(`
        SELECT (SELECT COUNT(*)::int FROM books) AS total_books,
          (SELECT COUNT(*)::int FROM orders WHERE status != 'returned') AS active_orders,
          (SELECT COUNT(*)::int FROM orders WHERE status != 'returned' AND return_by < $1) AS overdue,
          (SELECT COUNT(*)::int FROM users) AS students,
          (SELECT COUNT(*)::int FROM marathon_participants) AS marathon_participants
      `, [Date.now()]),
      query(`
        SELECT FLOOR(("at" - $1) / 86400000.0)::int AS day, COUNT(*)::int AS count
        FROM orders WHERE "at" >= $1 GROUP BY day ORDER BY day
      `, [Date.now() - 6 * 864e5]),
    ]);
    const ordersByDay = Array(7).fill(0);
    for (const row of weekly.rows) if (row.day >= 0 && row.day < 7) ordersByDay[row.day] = row.count;
    const row = stats.rows[0];
    return {
      totalBooks: row.total_books, activeOrders: row.active_orders,
      overdue: row.overdue, students: row.students, marathonParticipants: row.marathon_participants, weeklyOrders: ordersByDay,
    };
  },
  saveQuiz: async (bookId, config, questions) => transaction(async (client) => {
    await client.query(`
      INSERT INTO quizzes (book_id, pass_mark, time_limit, max_attempts)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT(book_id) DO UPDATE SET pass_mark=EXCLUDED.pass_mark,
        time_limit=EXCLUDED.time_limit, max_attempts=EXCLUDED.max_attempts
    `, [bookId, config.passMark, config.timeLimit, config.maxAttempts]);
    await client.query("DELETE FROM quiz_questions WHERE book_id=$1", [bookId]);
    for (let index = 0; index < questions.length; index += 1) {
      const item = questions[index];
      await client.query(`
        INSERT INTO quiz_questions (id, book_id, question, option_a, option_b, option_c, option_d, correct_option, position)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [`${bookId}-${index + 1}`, bookId, item.question, item.options[0], item.options[1], item.options[2], item.options[3], item.correct, index + 1]);
    }
  }),
  quizConfig: async (bookId) => {
    const result = await query("SELECT * FROM quizzes WHERE book_id=$1", [bookId]);
    const row = result.rows[0];
    return row ? { bookId: row.book_id, passMark: row.pass_mark, timeLimit: row.time_limit, maxAttempts: row.max_attempts } : null;
  },
  quizQuestions: async (bookId) => {
    const result = await query("SELECT * FROM quiz_questions WHERE book_id=$1 ORDER BY position", [bookId]);
    return result.rows.map((row) => ({
      id: row.id, question: row.question,
      options: [row.option_a, row.option_b, row.option_c, row.option_d],
      correct: row.correct_option, position: row.position,
    }));
  },
  quizAttemptCount: async (userId, bookId) => {
    const result = await query("SELECT COUNT(*)::int AS count FROM quiz_attempts WHERE user_id=$1 AND book_id=$2", [userId, bookId]);
    return result.rows[0].count;
  },
  recordQuizAttempt: async (attempt) => {
    await query(`
      INSERT INTO quiz_attempts (id, user_id, book_id, score, passed, attempted_at)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [attempt.id, attempt.userId, attempt.bookId, attempt.score, attempt.passed, attempt.attemptedAt]);
  },
  markFinished: async (userId, bookId, finishedAt) => {
    await query("INSERT INTO finished_books (user_id, book_id, finished_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [userId, bookId, finishedAt]);
  },
  saveMarathon: (marathon) => transaction(async (client) => {
    await client.query(`
      INSERT INTO marathons (id, title, description, prize_text, duration_days, status)
      VALUES ($1, $2, $3, $4, $5, 'coming')
      ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title, description=EXCLUDED.description,
        prize_text=EXCLUDED.prize_text, duration_days=EXCLUDED.duration_days,
        status='coming', start_at=NULL, end_at=NULL
    `, [marathon.id, marathon.title, marathon.description, marathon.prizeText, marathon.durationDays]);
    await client.query("DELETE FROM marathon_books WHERE marathon_id=$1", [marathon.id]);
    for (let index = 0; index < marathon.bookIds.length; index += 1) {
      await client.query("INSERT INTO marathon_books (marathon_id, book_id, position) VALUES ($1, $2, $3)", [marathon.id, marathon.bookIds[index], index + 1]);
    }
  }),
  getMarathon: async (id) => {
    const result = id
      ? await query("SELECT * FROM marathons WHERE id=$1", [id])
      : await query("SELECT * FROM marathons ORDER BY start_at DESC NULLS LAST, id DESC LIMIT 1");
    const row = result.rows[0];
    if (!row) return null;
    const books = await query(`
      SELECT books.* FROM marathon_books JOIN books ON books.id=marathon_books.book_id
      WHERE marathon_id=$1 ORDER BY position
    `, [row.id]);
    return {
      id: row.id, title: row.title, description: row.description, prizeText: row.prize_text,
      durationDays: row.duration_days, status: row.status,
      startAt: row.start_at === null ? null : Number(row.start_at),
      endAt: row.end_at === null ? null : Number(row.end_at),
      books: books.rows.map(toBook),
    };
  },
  startMarathon: async (id, now) => {
    const selected = await query("SELECT duration_days FROM marathons WHERE id=$1", [id]);
    if (!selected.rows[0]) return null;
    const duration = Number(selected.rows[0].duration_days);
    await query("UPDATE marathons SET status='running', start_at=$1, end_at=$2 WHERE id=$3", [now, now + duration * 864e5, id]);
    return store.getMarathon(id);
  },
  stopMarathon: async (id) => { await query("UPDATE marathons SET status='stopped' WHERE id=$1", [id]); return store.getMarathon(id); },
  resetMarathon: async (id) => {
    await transaction(async (client) => {
      await client.query("DELETE FROM marathon_participants WHERE marathon_id=$1", [id]);
      await client.query("UPDATE marathons SET status='coming', start_at=NULL, end_at=NULL WHERE id=$1", [id]);
    });
    return store.getMarathon(id);
  },
  joinMarathon: async (marathonId, userId, now) => {
    await query("INSERT INTO marathon_participants (marathon_id, user_id, joined_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [marathonId, userId, now]);
  },
  marathonParticipant: async (marathonId, userId) => {
    const result = await query("SELECT * FROM marathon_participants WHERE marathon_id=$1 AND user_id=$2", [marathonId, userId]);
    const row = result.rows[0];
    return row ? { prizeGiven: Boolean(row.prize_given) } : null;
  },
  marathonProgress: async (marathonId, userId) => {
    const marathon = await store.getMarathon(marathonId);
    if (!marathon) return null;
    const participant = await store.marathonParticipant(marathonId, userId);
    const result = participant ? await query(`
      SELECT COUNT(*)::int AS count FROM finished_books
      WHERE user_id=$1 AND book_id IN (SELECT book_id FROM marathon_books WHERE marathon_id=$2)
        AND finished_at>= $3 AND finished_at<= $4
    `, [userId, marathonId, marathon.startAt || 0, marathon.endAt || Number.MAX_SAFE_INTEGER]) : { rows: [{ count: 0 }] };
    return { participant: Boolean(participant), completed: Number(result.rows[0].count), total: 5, prizeGiven: participant?.prizeGiven ? true : false };
  },
  overallRanking: async (period = "all") => {
    const monthStart = Date.now() - 30 * 864e5;
    const result = period === "month"
      ? await query(`
          SELECT users.id, users.name, users.grade, COUNT(finished_books.book_id)::int AS finished_count,
            MAX(finished_books.finished_at) AS last_finished
          FROM finished_books JOIN users ON users.id=finished_books.user_id
          WHERE finished_books.finished_at>= $1 GROUP BY users.id
          ORDER BY finished_count DESC, last_finished ASC
        `, [monthStart])
      : await query(`
          SELECT users.id, users.name, users.grade, COUNT(finished_books.book_id)::int AS finished_count,
            MAX(finished_books.finished_at) AS last_finished
          FROM finished_books JOIN users ON users.id=finished_books.user_id
          GROUP BY users.id ORDER BY finished_count DESC, last_finished ASC
        `);
    return result.rows.map((row) => ({ id: row.id, name: publicName(row.name), grade: row.grade || "", finishedCount: row.finished_count, lastFinished: row.last_finished === null ? null : Number(row.last_finished) }));
  },
  marathonRanking: async (marathonId) => {
    const marathon = await store.getMarathon(marathonId);
    if (!marathon) return [];
    const result = await query(`
      SELECT users.id, users.name, users.grade, COUNT(finished_books.book_id)::int AS finished_count,
        MAX(finished_books.finished_at) AS finish_time
      FROM marathon_participants
      JOIN users ON users.id=marathon_participants.user_id
      LEFT JOIN finished_books ON finished_books.user_id=users.id
        AND finished_books.book_id IN (SELECT book_id FROM marathon_books WHERE marathon_id=$1)
        AND finished_books.finished_at>= $2 AND finished_books.finished_at<= $3
      WHERE marathon_participants.marathon_id=$1
      GROUP BY users.id HAVING COUNT(finished_books.book_id)>=5
      ORDER BY finish_time ASC
    `, [marathonId, marathon.startAt || 0, marathon.endAt || Number.MAX_SAFE_INTEGER]);
    return result.rows.map((row) => ({
      id: row.id, name: publicName(row.name), grade: row.grade || "",
      finishedCount: row.finished_count, finishTime: row.finish_time === null ? null : Number(row.finish_time),
    }));
  },
  createReservation: (reservation, holdDays) => transaction(async (client) => {
    const updated = await client.query("UPDATE books SET available=available-1 WHERE id=$1 AND available>0 RETURNING id", [reservation.bookId]);
    if (updated.rowCount !== 1) {
      await client.query("INSERT INTO waiting_queue (id, user_id, book_id, joined_at) VALUES ($1, $2, $3, $4) ON CONFLICT(user_id, book_id) DO NOTHING", [reservation.id + "-queue", reservation.userId, reservation.bookId, reservation.at]);
      return { queued: true };
    }
    await client.query(`
      INSERT INTO reservations (id, user_id, book_id, title, name, phone, days, "at", pickup_expires_at, return_by, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, 'reserved')
    `, [reservation.id, reservation.userId, reservation.bookId, reservation.title, reservation.name, reservation.phone, reservation.days, reservation.at, reservation.at + holdDays * 864e5]);
    const result = await client.query("SELECT * FROM reservations WHERE id=$1", [reservation.id]);
    return { queued: false, reservation: toReservation(result.rows[0]) };
  }),
  listReservations: async () => {
    const result = await query('SELECT * FROM reservations ORDER BY "at" DESC');
    return result.rows.map(toReservation);
  },
  reservationsForUser: async (userId) => {
    const result = await query('SELECT * FROM reservations WHERE user_id=$1 ORDER BY "at" DESC', [userId]);
    return result.rows.map(toReservation);
  },
  updateReservationStatus: (id, status, now = Date.now()) => transaction(async (client) => {
    const selected = await client.query("SELECT * FROM reservations WHERE id=$1 FOR UPDATE", [id]);
    const reservation = selected.rows[0];
    if (!reservation) return null;
    if (status === "taken" && reservation.status === "reserved") {
      await client.query("UPDATE reservations SET status='taken', picked_up_at=$1, return_by=$2 WHERE id=$3", [now, now + reservation.days * 864e5, id]);
    } else if (status === "returned" && reservation.status === "taken") {
      await client.query("UPDATE reservations SET status='returned', returned_at=$1 WHERE id=$2", [now, id]);
      if (reservation.book_id) await client.query("UPDATE books SET available=LEAST(copies, available+1) WHERE id=$1", [reservation.book_id]);
    } else if (status === "cancelled" && ["reserved", "taken"].includes(reservation.status)) {
      await client.query("UPDATE reservations SET status='cancelled', returned_at=$1 WHERE id=$2", [now, id]);
      if (reservation.book_id) await client.query("UPDATE books SET available=LEAST(copies, available+1) WHERE id=$1", [reservation.book_id]);
    } else {
      return toReservation(reservation);
    }
    const result = await client.query("SELECT * FROM reservations WHERE id=$1", [id]);
    return toReservation(result.rows[0]);
  }),
  expireReservations: async (now = Date.now()) => {
    const expired = await query("SELECT * FROM reservations WHERE status='reserved' AND pickup_expires_at<= $1", [now]);
    for (const reservation of expired.rows) {
      await transaction(async (client) => {
        const updated = await client.query(
          "UPDATE reservations SET status='expired' WHERE id=$1 AND status='reserved' AND pickup_expires_at<=$2 RETURNING book_id",
          [reservation.id, now],
        );
        if (updated.rowCount === 1 && updated.rows[0].book_id) {
          await client.query("UPDATE books SET available=LEAST(copies, available+1) WHERE id=$1", [updated.rows[0].book_id]);
        }
      });
    }
    return expired.rows.length;
  },
  startBorrow: async (borrow) => {
    await query(`
      INSERT INTO borrows (id, user_id, book_id, started_at, end_at, last_page, progress)
      VALUES ($1, $2, $3, $4, $5, 1, 0)
      ON CONFLICT(user_id, book_id) DO UPDATE SET
        started_at=EXCLUDED.started_at, end_at=EXCLUDED.end_at
      WHERE borrows.end_at <= EXCLUDED.started_at
    `, [borrow.id, borrow.userId, borrow.bookId, borrow.startedAt, borrow.endAt]);
    const result = await query("SELECT * FROM borrows WHERE user_id=$1 AND book_id=$2", [borrow.userId, borrow.bookId]);
    const row = result.rows[0];
    return row ? { id: row.id, userId: row.user_id, bookId: row.book_id, startedAt: Number(row.started_at), endAt: Number(row.end_at), lastPage: row.last_page, progress: row.progress } : null;
  },
  activeBorrow: async (userId, bookId, now = Date.now()) => {
    const result = await query("SELECT * FROM borrows WHERE user_id=$1 AND book_id=$2 AND end_at>$3", [userId, bookId, now]);
    const row = result.rows[0];
    return row ? { id: row.id, userId: row.user_id, bookId: row.book_id, startedAt: Number(row.started_at), endAt: Number(row.end_at), lastPage: row.last_page, progress: row.progress } : null;
  },
  saveBorrowProgress: async (userId, bookId, lastPage, progress) => {
    await query("UPDATE borrows SET last_page=$1, progress=$2 WHERE user_id=$3 AND book_id=$4 AND end_at>$5", [lastPage, progress, userId, bookId, Date.now()]);
  },
  saveSession: async (tokenHash, session) => {
    await query(`
      INSERT INTO sessions (token_hash, user_id, role, expires_at) VALUES ($1, $2, $3, $4)
      ON CONFLICT (token_hash) DO UPDATE SET user_id = EXCLUDED.user_id,
        role = EXCLUDED.role, expires_at = EXCLUDED.expires_at
    `, [tokenHash, session.userId || null, session.role, session.expiresAt]);
  },
  getSession: async (tokenHash) => {
    const result = await query("SELECT * FROM sessions WHERE token_hash = $1", [tokenHash]);
    const row = result.rows[0];
    return row ? { ...row, expires_at: Number(row.expires_at) } : null;
  },
  deleteSession: async (tokenHash) => query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]),
  removeExpiredSessions: async (now = Date.now()) => query("DELETE FROM sessions WHERE expires_at <= $1", [now]),
  close: () => pool.end(),
};

module.exports = store;
