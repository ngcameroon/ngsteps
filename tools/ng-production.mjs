// Runs `ng build` or `ng serve` for the platform with the real Firebase project:
// `npm run build:platform` or `npm run serve:production`.
//
// The project comes from the environment variable FIREBASE_WEBAPP_CONFIG, or from a file called
// `.env.local` that is not in Git. See `.env.example`.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

let config;
try {
  config = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG);
} catch {
  console.error('FIREBASE_WEBAPP_CONFIG is missing or is not JSON. See .env.example.');
  process.exit(1);
}
const missing = ['apiKey', 'authDomain', 'projectId'].filter((name) => !config[name]);
if (missing.length > 0) {
  console.error(`FIREBASE_WEBAPP_CONFIG has no ${missing.join(', ')}.`);
  process.exit(1);
}

const [command, ...rest] = process.argv.slice(2);
const options = [
  '--configuration',
  'production',
  '--define',
  `FIREBASE_CONFIG=${JSON.stringify(config)}`,
  // Different for each build, so that open tabs notice a newer version. See app/updates.ts.
  '--define',
  `BUILD_ID=${JSON.stringify(Date.now().toString(36))}`,
];
// Not through a shell, which would change the quotes.
spawn(
  process.execPath,
  ['node_modules/@angular/cli/bin/ng.js', command, 'platform', ...options, ...rest],
  { stdio: 'inherit' },
).on('exit', (code) => process.exit(code ?? 1));
