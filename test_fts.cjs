/** @format */

const Database = require("better-sqlite3");
try {
  const db = new Database(":memory:");
  db.exec("CREATE VIRTUAL TABLE t1 USING fts5(x, tokenize='trigram');");
  db.exec("INSERT INTO t1(x) VALUES ('ทดสอบภาษาไทย');");
  const res = db.prepare("SELECT * FROM t1 WHERE t1 MATCH 'ทดส*'").all();
  console.log("TRIGRAM_SUPPORTED:", res.length > 0);
} catch (err) {
  console.log("TRIGRAM_ERROR:", err.message);
}
