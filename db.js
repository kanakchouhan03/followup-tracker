// Storage for the app. All data lives in one in-memory object (`db`); call save() after changing it.
// - With MONGODB_URI set (hosting, e.g. MongoDB Atlas free tier), data is stored in MongoDB.
// - Without it, data is stored in a JSON file (data/db.json by default), as before.
// Only one server process should use the same database at a time.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { MongoClient } from 'mongodb';
import { FILE, USE_MONGO } from './paths.js';
import { listBackupFiles } from './backup.js';

const EMPTY = { users: [], sessions: [], leads: [], templates: [], loginLogs: [], settings: {}, gcal: {} };

// Functions to call after every save (e.g. the Google Calendar sync).
export const afterSave = new Set();
const MONGO_URI = process.env.MONGODB_URI || '';

export const storage = USE_MONGO ? 'mongodb' : 'file';

// ── JSON file ──
function loadFile() {
  try {
    const raw = fs.readFileSync(FILE, 'utf8');
    return { ...structuredClone(EMPTY), ...JSON.parse(raw) };
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(`Could not read ${FILE}:`, err.message);
      if (listBackupFiles().length) console.error('👉 Data file kharab lag rahi hai. restore-backup.bat chala kar backup se wapas laiye.');
      process.exit(1);
    }
    if (listBackupFiles().length) console.error('\n⚠️  Data file nahi mili, par backup maujood hai. Naya account mat banaiye: ye window band karke restore-backup.bat chalaiye.\n');
    return structuredClone(EMPTY);
  }
}

function saveFile() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE);
}

// ── MongoDB ──
// Each top-level key (users, leads, ...) is one document { _id: key, data } in the "store" collection.
// A save writes only the keys that changed since the last write.
let client;
let store;
const lastWritten = new Map();

async function loadMongo() {
  client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    await client.connect();
  } catch (err) {
    console.error('Could not connect to MongoDB (check MONGODB_URI and Atlas Network Access):', err.message);
    process.exit(1);
  }
  store = mongoCollection('store');
  const data = structuredClone(EMPTY);
  for (const doc of await store.find({}).toArray()) data[doc._id] = doc.data;
  for (const [key, value] of Object.entries(data)) lastWritten.set(key, JSON.stringify(value));
  return data;
}

async function writeMongo() {
  const ops = [];
  for (const [key, value] of Object.entries(db)) {
    if (value === undefined) continue;
    const json = JSON.stringify(value);
    if (lastWritten.get(key) === json) continue;
    ops.push({ key, json, op: { replaceOne: { filter: { _id: key }, replacement: { data: JSON.parse(json) }, upsert: true } } });
  }
  if (!ops.length) return;
  await store.bulkWrite(ops.map((o) => o.op), { ordered: false });
  for (const o of ops) lastWritten.set(o.key, o.json);
}

// Writes run one after another; several save() calls in the same moment become one write.
let queued = false;
let chain = Promise.resolve();

function queueMongoWrite() {
  if (queued) return;
  queued = true;
  chain = chain.then(async () => {
    queued = false;
    try {
      await writeMongo();
    } catch (err) {
      console.error('Saving to MongoDB failed, retrying in 5 seconds:', err.message);
      setTimeout(queueMongoWrite, 5000).unref();
    }
  });
}

// A collection in the app's MongoDB database (MongoDB mode only).
export function mongoCollection(name) {
  return client.db(process.env.MONGODB_DB || 'followup_tracker').collection(name);
}

export const db = storage === 'mongodb' ? await loadMongo() : loadFile();

// Replaces all stored data with `data` (used by the restore and import scripts).
export async function replaceAll(data) {
  for (const key of Object.keys(db)) delete db[key];
  Object.assign(db, structuredClone(EMPTY), data);
  if (storage === 'mongodb') {
    await flush();
    lastWritten.clear();
    await store.deleteMany({ _id: { $nin: Object.keys(db) } });
  }
  save();
  await flush();
}

export function save() {
  if (storage === 'mongodb') queueMongoWrite();
  else saveFile();
  for (const fn of afterSave) fn();
}

// Waits until every pending save has been written (use before exiting a script).
export async function flush() {
  if (storage !== 'mongodb') return;
  await chain;
}

export async function close() {
  await flush();
  if (client) await client.close();
}

export const uid = () => crypto.randomUUID();
