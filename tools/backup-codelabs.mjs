// Saves every published codelab: `npm run backup:codelabs`, or with a folder of your choice after
// `--`. It needs no password, because everyone may read published codelabs.
//
// It writes, in backups/<date>/ by default:
// - codelabs.json: every codelab exactly as Firestore stores it, nothing left out.
// - <address>.md: one file per codelab, that the editor can import again (Write, New codelab,
//   Import). A reviewer then publishes it at the same address.
//
// The project comes from FIREBASE_WEBAPP_CONFIG or `.env.local`, like `npm run build:platform`.
// With FIRESTORE_EMULATOR_HOST set, it reads the emulators instead.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
let project = 'demo-ngsteps';
if (!emulator) {
  try {
    project = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG).projectId;
  } catch {
    console.error('FIREBASE_WEBAPP_CONFIG is missing or is not JSON. See .env.example.');
    process.exit(1);
  }
}
const host = emulator ? `http://${emulator}` : 'https://firestore.googleapis.com';
const address = `${host}/v1/projects/${project}/databases/(default)/documents/codelabs`;

const documents = [];
let pageToken = '';
do {
  const url = `${address}?pageSize=300${pageToken && `&pageToken=${encodeURIComponent(pageToken)}`}`;
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`Firestore answered ${response.status}: ${await response.text()}`);
    process.exit(1);
  }
  const page = await response.json();
  documents.push(...(page.documents ?? []));
  pageToken = page.nextPageToken ?? '';
} while (pageToken);

const today = new Date().toISOString().slice(0, 10);
const folder = process.argv[2] ?? join('backups', today);
mkdirSync(folder, { recursive: true });
writeFileSync(
  join(folder, 'codelabs.json'),
  JSON.stringify({ project, savedAt: new Date().toISOString(), documents }, null, 2) + '\n',
);
for (const document of documents) {
  const id = document.name.slice(document.name.lastIndexOf('/') + 1);
  writeFileSync(join(folder, `${fileName(id)}.md`), toMarkdown(id, readFields(document.fields)));
}
console.log(`Saved ${documents.length} published codelabs in ${folder}`);

/** Firestore wraps each value in an object that names its type. */
function read(value) {
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(read);
  if (value.mapValue) return readFields(value.mapValue.fields ?? {});
  if (value.integerValue !== undefined) return Number(value.integerValue);
  return value.stringValue ?? value.doubleValue ?? value.timestampValue ?? value.booleanValue;
}

function readFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, read(value)]));
}

// Addresses are made from titles, but a file name must not contain these.
function fileName(id) {
  return id.replace(/[\\/:*?"<>|]/g, '-');
}

// The same as toMarkdown() in projects/platform/src/app/write/drafts/draft.ts, plus the details
// that the import reads.
function toMarkdown(id, codelab) {
  const oneLine = (text = '') => String(text).replace(/\s+/g, ' ').trim();
  const plain = (text) => oneLine(text).replace(/[\\`*_<>[\]#&|~]/g, '\\$&');
  const minutes = (value) => Math.max(0, Math.round(Number(value) || 0));
  const meta = [
    `id: ${id}`,
    `author: ${oneLine(codelab.author)}`,
    `summary: ${oneLine(codelab.summary)}`,
    `level: ${codelab.level ?? ''}`,
    `categories: ${(codelab.topics ?? []).join(', ')}`,
    `angular version: ${codelab.angularVersion ?? ''}`,
    `published: ${codelab.publishedAt ?? ''}`,
  ];
  return [
    `${meta.join('\n')}\n`,
    `# ${plain(codelab.title) || 'Untitled codelab'}\n`,
    ...(codelab.steps ?? []).map(
      (step) =>
        `## ${plain(step.title) || 'Untitled step'}\n` +
        `Duration: ${minutes(step.minutes)}\n\n${String(step.body ?? '').trim()}\n`,
    ),
  ].join('\n');
}
