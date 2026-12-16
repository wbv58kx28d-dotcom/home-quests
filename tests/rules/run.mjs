// Firestore security rules against the emulator (needs Java). Run: npm run test:rules
// Each tests/rules/*.mjs (except this one) exports default async ({ env, t }) and gets an empty database.
// Add one file per collection, so streams adding rules don't edit the same test file.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readdirSync, readFileSync } from 'fs';

const env = await initializeTestEnvironment({
  projectId: 'demo-hq',
  firestore: {
    rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'),
    host: '127.0.0.1',
    port: 8085,
  },
});
const t = async (n, p) => {
  try {
    await p;
    console.log('ok  ', n);
  } catch (e) {
    process.exitCode = 1;
    console.log('FAIL', n, e.message.slice(0, 120));
  }
};
const files = readdirSync(new URL('.', import.meta.url))
  .filter(f => f.endsWith('.mjs') && f !== 'run.mjs')
  .sort();
for (const f of files) {
  console.log(`# ${f}`);
  await env.clearFirestore();
  const mod = await import(new URL(f, import.meta.url));
  await mod.default({ env, t });
}
await env.cleanup();
