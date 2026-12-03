const store = require("../db/store");

Promise.resolve(store.init?.())
  .then(() => store.close())
  .then(() => console.log("Database schema is ready."))
  .catch((error) => {
    console.error("Database migration failed:", error.message);
    process.exitCode = 1;
  });
