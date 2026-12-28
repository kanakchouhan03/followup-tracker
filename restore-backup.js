// Data kho gaya ya kharab ho gaya? Ye script chalaiye (server band karke): node restore-backup.js
// With MONGODB_URI in .env it restores the online (MongoDB) data; otherwise the data file on this computer.
import './env.js';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { FILE, USE_MONGO } from './paths.js';
import { listBackups, readBackup, writeBackup } from './backup.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

if (USE_MONGO) {
  console.log('\n⚠️  Online (MongoDB) data restore hoga. Pehle Render dashboard mein app ko "Suspend" kariye,');
  console.log('   warna chalta hua server purana data wapas likh sakta hai. Restore ke baad "Resume" kariye.');
  if ((await rl.question('\nApp suspend kar diya? (haan likhiye): ')).trim().toLowerCase() !== 'haan') {
    console.log('Kuch nahi badla.');
    process.exit(0);
  }
} else {
  const port = Number(process.env.PORT) || 3000;
  try {
    await fetch(`http://localhost:${port}/api/auth/status`, { signal: AbortSignal.timeout(1500) });
    console.log('\n⚠️  Server abhi chal raha hai. Pehle server wali kaali window band kariye, phir ye dobara chalaiye.\n');
    process.exit(1);
  } catch {
    // server is not running — safe to replace the data file
  }
}

const good = [];
for (const name of await listBackups()) {
  const d = await readBackup(name);
  if (d?.leads && d?.users) good.push({ name, data: d, leads: d.leads.length, users: d.users.length });
  else console.log(`(${name} padha nahi ja raha, chhod diya)`);
}
if (!good.length) {
  console.log('\nKoi backup nahi mila.\n');
  process.exit(1);
}

console.log('\nBackups (sabse naya upar):');
good.forEach((b, i) => console.log(`  ${i + 1}. ${b.name.slice(3)}  –  ${b.leads} leads, ${b.users} accounts`));
const pick = good[Number(await rl.question('\nKaunsa wapas lana hai? Number likhiye (band karne ke liye Enter): ')) - 1];
rl.close();
if (!pick) {
  console.log('Kuch nahi badla.');
  process.exit(0);
}

const aside = `before-restore-${Date.now()}`;
if (USE_MONGO) {
  const { db, replaceAll, close } = await import('./db.js');
  await writeBackup(aside, db); // the current data is kept, in case the wrong day was picked
  console.log(`\nAbhi wala data MongoDB mein "${aside}" naam se rakha hai.`);
  await replaceAll(pick.data);
  await close();
  console.log(`\n✅ ${pick.name.slice(3)} ka data wapas aa gaya (${pick.leads} leads). Ab Render mein app "Resume" kariye.\n`);
} else {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  if (fs.existsSync(FILE)) {
    fs.copyFileSync(FILE, `${FILE}.${aside}`); // the current data is kept, in case the wrong day was picked
    console.log(`\nAbhi wala data yahan rakha hai: ${FILE}.${aside}`);
  }
  fs.writeFileSync(FILE, JSON.stringify(pick.data, null, 2));
  console.log(`\n✅ ${pick.name.slice(3)} ka data wapas aa gaya (${pick.leads} leads). Ab start.bat chalaiye.\n`);
}
process.exit(0);
