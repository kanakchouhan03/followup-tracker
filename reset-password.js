// Admin password bhool gayi? Ye script chalaiye (server band karke): node reset-password.js
import './env.js';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { db, save, close, storage } from './db.js';

if (storage === 'mongodb') {
  // the online server keeps its own copy in memory and would write the old password back
  console.log('\n⚠️  Online (MongoDB) data badlega. Pehle Render dashboard mein app ko "Suspend" kariye, aur baad mein "Resume".');
} else {
  const port = Number(process.env.PORT) || 3000;
  try {
    await fetch(`http://localhost:${port}/api/auth/status`, { signal: AbortSignal.timeout(1500) });
    console.log('\n⚠️  Server abhi chal raha hai. Pehle server wali kaali window band kariye, phir ye dobara chalaiye.\n');
    process.exit(1);
  } catch {
    // server is not running — safe to edit the data file
  }
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const admins = db.users.filter((u) => u.role === 'admin');
if (!admins.length) {
  console.log('Koi admin account nahi mila.');
  process.exit(1);
}
console.log('\nAdmin accounts:');
admins.forEach((u, i) => console.log(`  ${i + 1}. ${u.name} <${u.email}>`));
const pick = admins.length === 1 ? 1 : Number(await rl.question('\nKiska password badalna hai? Number likhiye: '));
const user = admins[pick - 1];
if (!user) {
  console.log('Galat number.');
  process.exit(1);
}
const pw = await rl.question(`\n${user.name} ka naya password likhiye (kam se kam 6 characters): `);
rl.close();
if (pw.trim().length < 6) {
  console.log('Password bahut chhota hai. Kuch nahi badla.');
  process.exit(1);
}
const salt = crypto.randomBytes(16).toString('hex');
user.passwordHash = `${salt}:${crypto.scryptSync(pw.trim(), salt, 64).toString('hex')}`;
user.active = true;
user.status = 'approved';
db.sessions = db.sessions.filter((s) => s.userId !== user.id);
save();
await close(); // waits until MongoDB has the change
console.log(
  storage === 'mongodb'
    ? `\n✅ Password badal gaya. Ab Render mein app "Resume" kariye aur ${user.email} se naye password se login kariye.\n`
    : `\n✅ Password badal gaya. Ab start.bat chalaiye aur ${user.email} se naye password se login kariye.\n`,
);
process.exit(0);
