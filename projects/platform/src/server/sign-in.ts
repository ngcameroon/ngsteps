import type { Request, Response } from 'express';
import { firebaseConfig } from '../app/firebase-config';

/** Where Firebase's own sign-in pages are. */
export const SIGN_IN_PATH = '/__/auth';

// Headers that describe how the answer travelled, not what it is. fetch() has already unpacked it.
const HOP_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'transfer-encoding',
]);

/**
 * Shows Firebase's sign-in pages under the site's own address, so that Google and GitHub say "Sign
 * in to steps.ngcameroon.com". It works once `authDomain` is the site's address. See
 * https://firebase.google.com/docs/auth/web/redirect-best-practices (option 3).
 */
export async function forwardSignIn(req: Request, res: Response): Promise<void> {
  // Google and GitHub send people back with a plain link.
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.sendStatus(405);
    return;
  }
  const answer = await fetch(
    `https://${firebaseConfig.projectId}.firebaseapp.com${req.originalUrl}`,
    {
      method: req.method,
      headers: {
        accept: req.get('accept') ?? '*/*',
        'accept-language': req.get('accept-language') ?? '',
        'user-agent': req.get('user-agent') ?? '',
      },
      redirect: 'manual',
    },
  );
  res.status(answer.status);
  answer.headers.forEach((value, name) => {
    if (!HOP_HEADERS.has(name)) res.setHeader(name, value);
  });
  res.send(Buffer.from(await answer.arrayBuffer()));
}
