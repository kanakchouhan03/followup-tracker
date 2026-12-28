// Where the data and its backups live. Import './env.js' first if .env should be read.
import path from 'node:path';

// With MONGODB_URI set, data and backups are kept in MongoDB; otherwise in files.
export const USE_MONGO = !!process.env.MONGODB_URI;
export const FILE = path.resolve(process.env.DB_FILE || 'data/db.json');
export const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR || path.join(path.dirname(FILE), 'backups'));
