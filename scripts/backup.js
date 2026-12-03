require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const store = require("../db/store");

const dataDir = process.env.DATA_DIR || path.join(__dirname, "..", "data");
if (!store.db || typeof store.db.backup !== "function") {
  console.error("The SQLite backup command cannot back up a PostgreSQL database; use the database provider's backup tools.");
  process.exit(1);
}
const destination = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(dataDir, "backups", `library-${new Date().toISOString().replace(/[:.]/g, "-")}.sqlite`);
fs.mkdirSync(path.dirname(destination), { recursive: true });

store.db.backup(destination)
  .then(() => {
    store.close();
    console.log(`SQLite backup written to ${destination}`);
  })
  .catch((error) => {
    store.close();
    console.error("SQLite backup failed:", error.message);
    process.exitCode = 1;
  });
