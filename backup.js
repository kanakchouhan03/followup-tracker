// Daily automatic backup: one copy of all data per day, the last 30 days are kept.
// Today's copy is refreshed every hour; the copies of earlier days are never touched.
// File storage: copies are files in BACKUP_DIR. MongoDB storage: copies are documents in the
// "backups" collection (hosting disks are wiped on restart, so files would not survive there).
import fs from 'node:fs';
import path from 'node:path';
import { BACKUP_DIR, USE_MONGO } from './paths.js';

const KEEP_DAYS = 30;
const NAME = /^db-\d{4}-\d{2}-\d{2}$/; // backup name; files add ".json"

const today = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// Loaded only in MongoDB mode, so the file-mode restore script works even if the data file is damaged.
const backupsCollection = async () => (await import('./db.js')).mongoCollection('backups');

// File mode only (sync): backup names, newest first
export function listBackupFiles() {
  try {
    return fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.endsWith('.json') && NAME.test(f.slice(0, -5)))
      .map((f) => f.slice(0, -5))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

// backup names, newest first
export async function listBackups() {
  if (!USE_MONGO) return listBackupFiles();
  const docs = await (await backupsCollection()).find({}, { projection: { _id: 1 } }).toArray();
  return docs.map((d) => d._id).filter((id) => NAME.test(id)).sort().reverse();
}

// the saved data of one backup, or null if it is missing or damaged
export async function readBackup(name) {
  try {
    if (!USE_MONGO) return JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, `${name}.json`), 'utf8'));
    const doc = await (await backupsCollection()).findOne({ _id: name });
    return doc ? JSON.parse(doc.json) : null;
  } catch {
    return null;
  }
}

// Saves a copy under any name (also used to keep the current data before a restore).
export async function writeBackup(name, db) {
  const json = JSON.stringify(db);
  if (!USE_MONGO) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const file = path.join(BACKUP_DIR, `${name}.json`);
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, file);
    return file;
  }
  // stored as text: one document, no field-name limits, read back exactly as written
  await (await backupsCollection()).replaceOne({ _id: name }, { json, at: new Date() }, { upsert: true });
  return `MongoDB backups/${name}`;
}

async function removeBackup(name) {
  if (!USE_MONGO) fs.rmSync(path.join(BACKUP_DIR, `${name}.json`), { force: true });
  else await (await backupsCollection()).deleteOne({ _id: name });
}

export async function backupNow(db) {
  if (!db.users.length) return null; // nothing set up yet, or the data is gone: do not save an empty copy
  const name = `db-${today()}`;
  const previous = await readBackup(name);
  if (previous && db.leads.length < (previous.leads?.length || 0) / 2) {
    console.error(`⚠️  Backup nahi badla: leads achanak aadhi se kam ho gayi hain. Purani copy surakshit hai: ${name}`);
    return null;
  }
  const where = await writeBackup(name, db);
  for (const old of (await listBackups()).slice(KEEP_DAYS)) await removeBackup(old);
  return where;
}

export function startBackups(db) {
  const run = async () => {
    try {
      return await backupNow(db);
    } catch (err) {
      console.error('⚠️  Backup nahi ban paya:', err.message); // the app itself keeps running
      return null;
    }
  };
  run().then((where) => where && console.log(`💾 Aaj ka backup: ${where}`));
  setInterval(run, 60 * 60_000).unref();
}
