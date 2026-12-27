import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

export const db = new Database(process.env.DB_FILE || 'krikbuzz.sqlite');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'fan', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, title TEXT NOT NULL, team_a TEXT NOT NULL, team_b TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'live', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS balls(id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, seq INTEGER NOT NULL, innings INTEGER NOT NULL, over_number INTEGER NOT NULL, ball_in_over INTEGER NOT NULL, runs INTEGER NOT NULL, batter_runs INTEGER NOT NULL, extra_type TEXT, wickets INTEGER NOT NULL DEFAULT 0, legal INTEGER NOT NULL DEFAULT 1, commentary TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(match_id,seq), FOREIGN KEY(match_id) REFERENCES matches(id));
CREATE TABLE IF NOT EXISTS predictions(id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, user_id INTEGER NOT NULL, innings INTEGER NOT NULL, over_number INTEGER NOT NULL, bucket TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, scored INTEGER NOT NULL DEFAULT 0, UNIQUE(match_id,user_id,innings,over_number), FOREIGN KEY(user_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, user_id INTEGER NOT NULL, text TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id));
`);

const demo = db.prepare('SELECT id FROM matches WHERE id=?').get('demo');
if (!demo) db.prepare('INSERT INTO matches(id,title,team_a,team_b,status) VALUES(?,?,?,?,?)').run('demo','India vs Australia · Live Demo','India','Australia','live');
const adminEmail = process.env.ADMIN_EMAIL || 'admin@krikbuzz.local';
if (!db.prepare('SELECT id FROM users WHERE email=?').get(adminEmail)) {
  db.prepare('INSERT INTO users(email,password_hash,name,role) VALUES(?,?,?,?)').run(adminEmail,bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'ChangeMe123!',10),'Krikbuzz Admin','admin');
}
