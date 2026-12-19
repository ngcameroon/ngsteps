import type { CodelabSummary } from '../app/catalogue/codelab-summary';
import { findCodelab, loadCodelabs } from './codelabs';
import type { Request, Response } from 'express';
import { SITE_PREVIEW, drawPreview, toPreview } from './preview';
import { forwardSignIn } from './sign-in';
import { reviewEmail } from './email';
import { decryptContact, encryptContact, makeKey } from './notify';
import { toSitemap } from './sitemap';

const codelab: CodelabSummary = {
  id: 'forms & more',
  title: 'Forms <that> help & "guide"',
  summary: '',
  author: 'Ada',
  level: 'beginner',
  topics: [],
  stepMinutes: [1, 0, 5],
};

describe('server', () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (body: object, status = 200) => {
    const request = vi.fn(async (_: string) => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', request);
    return request;
  };

  it('lists every step in the sitemap', () => {
    const sitemap = toSitemap([codelab]);
    expect(sitemap.match(/<loc>/g)?.length).toBe(7);
    expect(sitemap).toContain('<loc>https://steps.ngcameroon.com/privacy</loc>');
    expect(sitemap).toContain(
      '<loc>https://steps.ngcameroon.com/codelabs/forms%20%26%20more</loc>',
    );
    expect(sitemap).toContain('more?step=3</loc>');
  });

  it('finds codelabs that come with the site, and those that creators published', async () => {
    const request = answer({});
    expect((await loadCodelabs()).map(({ id }) => id)).toContain('tour');
    // Firestore does not read a plus as a space.
    expect(request.mock.calls[0][0]).toContain('orderBy=publishedAt%20desc');
    expect((await findCodelab('tour'))?.title).toBe('Feature tour');
    answer({}, 404);
    expect(await findCodelab('nope')).toBeUndefined();
    answer({}, 500);
    await expect(findCodelab('nope')).rejects.toThrow('500');
  });

  it('draws a picture for shared links, whatever is in the title', async () => {
    expect(toPreview(codelab).details).toBe('Beginner, 3 steps, 6 min. By Ada');
    for (const preview of [
      SITE_PREVIEW,
      toPreview(codelab),
      { ...SITE_PREVIEW, title: 'x'.repeat(100) },
    ]) {
      const png = await drawPreview(preview);
      expect([...png.slice(1, 4)]).toEqual([0x50, 0x4e, 0x47]);
      // Width and height.
      const view = new DataView(png.buffer, png.byteOffset);
      expect([view.getUint32(16), view.getUint32(20)]).toEqual([1200, 630]);
    }
  });

  it("passes Firebase's sign-in pages through, without how they travelled", async () => {
    const request = vi.fn(
      async (_: string, _init?: RequestInit) =>
        new Response('<html>', {
          headers: { 'content-type': 'text/html', 'content-encoding': 'gzip' },
        }),
    );
    vi.stubGlobal('fetch', request);
    const headers: Record<string, string> = {};
    const res = {
      status: vi.fn(),
      setHeader: (name: string, value: string) => (headers[name] = value),
      send: vi.fn(),
    };
    const req = { method: 'GET', originalUrl: '/__/auth/handler?x=1', get: () => undefined };
    await forwardSignIn(req as unknown as Request, res as unknown as Response);
    expect(request.mock.calls[0][0]).toBe(
      'https://demo-ngsteps.firebaseapp.com/__/auth/handler?x=1',
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(headers).toEqual({ 'content-type': 'text/html' });
    expect(String(res.send.mock.calls[0][0])).toBe('<html>');
  });

  it('refuses to pass on anything but reading', async () => {
    const res = { sendStatus: vi.fn() };
    const req = { method: 'POST', originalUrl: '/__/auth/handler' };
    await forwardSignIn(req as unknown as Request, res as unknown as Response);
    expect(res.sendStatus).toHaveBeenCalledWith(405);
  });

  describe('emails to creators', () => {
    const contact = { uid: 'ada', email: 'ada@example.com', draftId: 'd1' };

    it('keeps the address unreadable, and only this server can read it back', async () => {
      const key = await makeKey('secret');
      const text = await encryptContact(contact, key);
      expect(text).not.toContain('ada');
      expect(await decryptContact(text, key)).toEqual(contact);
      expect(await decryptContact(text, await makeKey('another secret'))).toBeUndefined();
      const changed = text.slice(0, -2) + (text.endsWith('A') ? 'BB' : 'AA');
      expect(await decryptContact(changed, key)).toBeUndefined();
      expect(await decryptContact('nonsense', key)).toBeUndefined();
    });

    it('says what happened, with the right link, as a page and as plain text', () => {
      const live = reviewEmail('ada@example.com', 'published', 'Forms', 'd1', 'forms');
      expect(live.subject).toBe('“Forms” is published');
      const back = reviewEmail('ada@example.com', 'changes', 'A\nlab', 'd1');
      expect(back.subject).toBe('“A lab” needs a few changes');
      for (const part of ['text', 'html'] as const) {
        expect(live[part]).toContain('https://steps.ngcameroon.com/codelabs/forms');
        expect(back[part]).toContain('https://steps.ngcameroon.com/write/d1');
      }
      expect(reviewEmail('a@b.c', 'unpublished', '', 'd1').subject).toBe(
        'Your codelab was taken off the site',
      );
    });

    it('shows a title as text, whatever is in it', () => {
      const title = '<img src=x> & "more"';
      const { html, text } = reviewEmail('ada@example.com', 'changes', title, 'd1');
      expect(html).not.toContain('<img');
      expect(html).toContain('&lt;img src=x&gt; &amp; &quot;more&quot;');
      expect(text).toContain(title);
    });
  });
});
