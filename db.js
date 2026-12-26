// Tiny JSON-file database. Good for a small coaching team (hundreds/thousands of leads).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const FILE = path.resolve(process.env.DB_FILE || 'data/db.json');

const EMPTY = { users: [], sessions: [], leads: [], templates: [], loginLogs: [], settings: {} };

function load() {
  try {
    const raw = fs.readFileSync(FILE, 'utf8');
    return { ...EMPTY, ...JSON.parse(raw) };
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(`Could not read ${FILE}:`, err.message);
      process.exit(1);
    }
    return structuredClone(EMPTY);
  }
}

export const db = load();

export function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE);
}

export const uid = () => crypto.randomUUID();
