import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { usesEmulators } from './app/firebase-config';
import { BUILD, VERSION_PATH } from './app/updates';
import { findCodelab, loadCodelabs } from './server/codelabs';
import { CONTACT_PATH, REVIEW_PATH, makeContact, notifyReview } from './server/notify';
import { SITE_PREVIEW, drawPreview, toPreview } from './server/preview';
import { SIGN_IN_PATH, forwardSignIn } from './server/sign-in';
import { toSitemap } from './server/sitemap';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

app.use(express.static(browserDistFolder, { maxAge: '1y', index: false, redirect: false }));

if (!usesEmulators) app.use(SIGN_IN_PATH, (req, res, next) => forwardSignIn(req, res).catch(next));

// Which version is online, for tabs that stayed open. See app/updates.ts.
app.get(VERSION_PATH, (_, res) => {
  res.set('Cache-Control', 'no-store').json({ build: BUILD ?? null });
});

// A script or style that is not there belongs to an older version. A short answer is enough. Not
// with `ng serve`, which serves its own files.
if (BUILD !== undefined) {
  app.get(/\.(?:js|mjs|css|map)$/, (_, res) => {
    res.sendStatus(404);
  });
}

// Emails to creators about reviews. See server/notify.ts.
app.post(CONTACT_PATH, express.json(), (req, res, next) => makeContact(req, res).catch(next));
app.post(REVIEW_PATH, express.json(), (req, res, next) => notifyReview(req, res).catch(next));

app.get('/sitemap.xml', async (_, res) => {
  const sitemap = toSitemap(await loadCodelabs());
  res.set('Cache-Control', 'public, max-age=3600').type('application/xml').send(sitemap);
});

// The pictures of shared links.
app.get('/previews/:name.png', async (req, res) => {
  const { name } = req.params;
  const codelab = name === 'site' ? undefined : await findCodelab(name);
  if (name !== 'site' && !codelab) {
    res.sendStatus(404);
    return;
  }
  const picture = await drawPreview(codelab ? toPreview(codelab) : SITE_PREVIEW);
  res.set('Cache-Control', 'public, max-age=86400').type('png').send(Buffer.from(picture));
});

// Everything else is a page.
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) throw error;
    console.log(`ngSteps is at http://localhost:${port}`);
  });
}

/** For `ng serve`, the build, and hosts that start the server themselves. */
export const reqHandler = createNodeRequestHandler(app);
