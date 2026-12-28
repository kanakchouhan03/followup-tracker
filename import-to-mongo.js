// Moves the data of this computer (data/db.json) into MongoDB, once, before going online.
// Put MONGODB_URI in .env, then run: node import-to-mongo.js
import './env.js';
import fs from 'node:fs';
import { FILE, USE_MONGO } from './paths.js';

if (!USE_MONGO) {
  console.log('\n.env mein MONGODB_URI nahi mila. Pehle MongoDB Atlas ka connection link .env mein daaliye.\n');
  process.exit(1);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
} catch (err) {
  console.log(`\n${FILE} padha nahi ja saka: ${err.message}\n`);
  process.exit(1);
}

const { db, replaceAll, close } = await import('./db.js');
if (db.users.length && !process.argv.includes('--overwrite')) {
  console.log(`\n⚠️  MongoDB mein pehle se ${db.users.length} accounts aur ${db.leads.length} leads hain. Kuch nahi badla.`);
  console.log('   Unhe hata kar is computer ka data daalna hai to chalaiye: node import-to-mongo.js --overwrite\n');
  await close();
  process.exit(1);
}

await replaceAll(data);
await close();
console.log(`\n✅ ${data.users?.length || 0} accounts aur ${data.leads?.length || 0} leads MongoDB mein aa gayi.\n`);
process.exit(0);
