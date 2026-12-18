import type { CodelabSummary } from '../app/catalogue/codelab-summary';
import { findCodelab, loadCodelabs } from './codelabs';
import { SITE_PREVIEW, drawPreview, toPreview } from './preview';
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
});
