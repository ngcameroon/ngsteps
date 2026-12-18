import type { Request, Response } from 'express';
import { createRemoteJWKSet, decodeJwt, jwtVerify } from 'jose';
import { firebaseConfig, usesEmulators } from '../app/firebase-config';
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from '../app/site';

/**
 * Emails creators when a reviewer answers. The site never shows a creator's email address, and the
 * database never stores it in plain text: when they send a codelab for review, the server encrypts
 * it into the draft, and only the server can read it again. Mail goes out through Resend.
 *
 * Settings, in the environment: RESEND_API_KEY, NOTIFY_SECRET (any long random text), and
 * MAIL_FROM. With the emulators, emails are printed instead of sent.
 */
export const CONTACT_PATH = '/notify/contact';
export const REVIEW_PATH = '/notify/review';

export type Outcome = 'published' | 'changes' | 'unpublished';
const OUTCOMES: readonly Outcome[] = ['published', 'changes', 'unpublished'];

interface Contact {
  readonly uid: string;
  readonly email: string;
  readonly draftId: string;
}

export interface Email {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

const env = (name: string) => process.env[name] || undefined;

/** AES-GCM, with a key made from the secret text. */
export async function makeKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function secretKey(): Promise<CryptoKey | undefined> {
  const secret = env('NOTIFY_SECRET') ?? (usesEmulators ? 'only-for-the-emulators' : undefined);
  return secret === undefined ? undefined : makeKey(secret);
}

export async function encryptContact(contact: Contact, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(contact));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
  return Buffer.concat([iv, sealed]).toString('base64url');
}

/** Undefined when it was not made with this key, or was changed since. */
export async function decryptContact(text: string, key: CryptoKey): Promise<Contact | undefined> {
  try {
    const bytes = Buffer.from(text, 'base64url');
    const iv = bytes.subarray(0, 12);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, bytes.subarray(12));
    return JSON.parse(new TextDecoder().decode(data)) as Contact;
  } catch {
    return undefined;
  }
}

const oneLine = (text: unknown) =>
  String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || 'your codelab';

const FOOTER = `\n\n${SITE_NAME}, by Angular Cameroon\nYou get this email because you sent a codelab for review. Questions? Reply to this email.\n`;

export function reviewEmail(
  to: string,
  outcome: Outcome,
  title: string,
  draftId: string,
  address?: string,
): Email {
  const name = `“${oneLine(title)}”`;
  const editor = `${SITE_URL}/write/${encodeURIComponent(draftId)}`;
  switch (outcome) {
    case 'published':
      return {
        to,
        subject: `${name} is published on ${SITE_NAME}`,
        text:
          `Good news: a reviewer published your codelab ${name}. Everyone can read it now:\n` +
          `${SITE_URL}/codelabs/${encodeURIComponent(address ?? '')}\n\n` +
          `Thank you for writing it.${FOOTER}`,
      };
    case 'changes':
      return {
        to,
        subject: `A reviewer asked for changes to ${name}`,
        text:
          `A reviewer read your codelab ${name} and left comments. Open it to read them and make ` +
          `the changes:\n${editor}\n\nWhen you are done, send it for review again.${FOOTER}`,
      };
    case 'unpublished':
      return {
        to,
        subject: `${name} was taken off ${SITE_NAME}`,
        text:
          `A reviewer took your codelab ${name} off the site, and left a comment that explains ` +
          `why. It is a draft again:\n${editor}\n\nChange it, then send it for review again.${FOOTER}`,
      };
  }
}

const keys = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  ),
);

/** Who sent the request, from their Firebase sign-in token. Undefined when it is not valid. */
async function signedIn(req: Request): Promise<{ uid: string; email?: string } | undefined> {
  const token = /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1];
  if (!token) return undefined;
  try {
    // The emulators sign nothing, and never hold real accounts.
    const claims = usesEmulators
      ? decodeJwt(token)
      : (
          await jwtVerify(token, keys, {
            issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
            audience: firebaseConfig.projectId,
          })
        ).payload;
    if (!claims.sub) return undefined;
    return {
      uid: claims.sub,
      email: typeof claims['email'] === 'string' ? claims['email'] : undefined,
    };
  } catch {
    return undefined;
  }
}

const firestore = usesEmulators ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com';
const documents = `${firestore}/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

/** Asks Firestore with the visitor's own token, so that the security rules decide. */
async function isReviewer(req: Request, uid: string): Promise<boolean> {
  const response = await fetch(`${documents}/reviewers/${encodeURIComponent(uid)}`, {
    headers: { authorization: req.get('authorization') ?? '' },
  });
  return response.ok;
}

/** The title of a published codelab, if it was published from this draft. */
async function publishedTitle(address: string, draftId: string): Promise<string | undefined> {
  const response = await fetch(
    `${documents}/codelabs/${encodeURIComponent(address)}?mask.fieldPaths=title&mask.fieldPaths=draftId`,
  );
  if (!response.ok) return undefined;
  const { fields } = (await response.json()) as {
    fields?: Record<string, { stringValue?: string }>;
  };
  return fields?.['draftId']?.stringValue === draftId ? fields['title']?.stringValue : undefined;
}

async function send(email: Email): Promise<boolean> {
  const apiKey = env('RESEND_API_KEY');
  if (!apiKey) {
    if (!usesEmulators) return false;
    console.log(`Email to ${email.to}: ${email.subject}\n${email.text}`);
    return true;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env('MAIL_FROM') ?? `${SITE_NAME} <steps@ngcameroon.com>`,
      reply_to: CONTACT_EMAIL,
      to: [email.to],
      subject: email.subject,
      text: email.text,
    }),
  });
  if (!response.ok) console.error(`Resend answered ${response.status}: ${await response.text()}`);
  return response.ok;
}

/** For a creator who sends a codelab for review: their address, encrypted for this draft. */
export async function makeContact(req: Request, res: Response): Promise<void> {
  const key = await secretKey();
  const person = await signedIn(req);
  const draftId = (req.body as { draftId?: unknown } | undefined)?.draftId;
  if (!key) {
    res.sendStatus(503);
  } else if (!person?.email) {
    res.sendStatus(401);
  } else if (typeof draftId !== 'string' || !draftId) {
    res.sendStatus(400);
  } else {
    const contact = await encryptContact({ uid: person.uid, email: person.email, draftId }, key);
    res.json({ contact });
  }
}

/** For a reviewer who has answered: tells the creator. */
export async function notifyReview(req: Request, res: Response): Promise<void> {
  const key = await secretKey();
  const body = (req.body ?? {}) as Record<string, unknown>;
  const { draftId, outcome, contact, title, address } = body;
  const person = await signedIn(req);
  if (!key) {
    res.sendStatus(503);
    return;
  }
  if (!person || !(await isReviewer(req, person.uid))) {
    res.sendStatus(403);
    return;
  }
  const to = typeof contact === 'string' ? await decryptContact(contact, key) : undefined;
  if (
    !to ||
    typeof draftId !== 'string' ||
    to.draftId !== draftId ||
    !OUTCOMES.includes(outcome as Outcome)
  ) {
    res.sendStatus(400);
    return;
  }
  let name = typeof title === 'string' ? title : '';
  if (outcome === 'published') {
    // Only for a codelab that is really online, with its real title.
    const published =
      typeof address === 'string' ? await publishedTitle(address, draftId) : undefined;
    if (published === undefined) {
      res.sendStatus(409);
      return;
    }
    name = published;
  }
  const email = reviewEmail(to.email, outcome as Outcome, name, draftId, address as string);
  res.sendStatus((await send(email)) ? 204 : 502);
}
