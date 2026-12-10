import Database from "better-sqlite3";
import fs from "node:fs";
fs.mkdirSync("data", {recursive:true});
export const db = new Database("data/bot.db");
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS contacts(
 wa_id TEXT PRIMARY KEY, name TEXT DEFAULT '', opted_in INTEGER DEFAULT 0,
 blocked INTEGER DEFAULT 0, ai_enabled INTEGER DEFAULT 1, language TEXT DEFAULT 'id',
 first_seen TEXT DEFAULT CURRENT_TIMESTAMP, last_seen TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT, wa_id TEXT, direction TEXT, body TEXT,
 status TEXT DEFAULT 'received', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS logs(
 id INTEGER PRIMARY KEY AUTOINCREMENT, level TEXT, message TEXT,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS feedback(
 id INTEGER PRIMARY KEY AUTOINCREMENT, wa_id TEXT, kind TEXT, body TEXT,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);
export function log(level, message){
 db.prepare("INSERT INTO logs(level,message) VALUES(?,?)").run(level,String(message).slice(0,1500));
 console.log(`[${level}] ${message}`);
}
export function setting(key, fallback=""){
 const row=db.prepare("SELECT value FROM settings WHERE key=?").get(key);
 return row?.value ?? fallback;
}
export function setSetting(key,value){
 db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key,String(value));
}
