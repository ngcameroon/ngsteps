// Makes everyone who has signed in on the local emulators a reviewer. Run it with
// `npm run emulators:reviewer`. On the real project, add reviewers in the Firebase console.
const project = 'demo-ngsteps';
// The emulators accept this instead of a password.
const headers = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

async function call(url, options) {
  const response = await fetch(url, { headers, ...options });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

const accounts = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${project}/accounts:query`;
const { userInfo = [] } = await call(accounts, { method: 'POST', body: '{}' });
if (userInfo.length === 0) console.log('Nobody has signed in yet. Sign in at /write first.');
for (const { localId, displayName } of userInfo) {
  const reviewers = `http://127.0.0.1:8085/v1/projects/${project}/databases/(default)/documents/reviewers`;
  await call(`${reviewers}/${localId}`, { method: 'PATCH', body: '{"fields":{}}' });
  console.log(`${displayName || localId} is now a reviewer.`);
}
