import MarkdownIt from 'markdown-it';

/** Prefix of the HTML comment that stands in for a `<<file.md>>` line. */
export const IMPORT_COMMENT_PREFIX = 'codelab-import:';

/** Attributes that carry a code fence's options to the HTML. */
export const FILENAME_ATTRIBUTE = 'data-filename';
export const LINES_ATTRIBUTE = 'data-lines';

/** Same pattern as claat's `importsTagRegexp`: must fill a whole, unindented line. */
const IMPORT_LINE = /^<<([^<>()]+\.md)>>\s*$/;

/** `---`-fenced front matter at the very top of the document. */
const FRONT_MATTER = /^(\s*---[ \t]*\n)([\s\S]*?)\n(---[ \t]*(?:\n|$))/;

/**
 * claat uses goldmark's Typographer. Only its dash and guillemet replacements are
 * reproduced: claat converts curly quotes and ellipses back to ASCII afterwards.
 */
const TYPOGRAPHY = new Map([
  ['---', '—'],
  ['--', '–'],
  ['<<', '«'],
  ['>>', '»'],
]);

const md = createMarkdownIt();

/** Converts claat-flavoured Markdown to HTML. Raw HTML is passed through. */
export function markdownToHtml(markdown: string): string {
  return md.render(markdown);
}

/**
 * Makes front matter safe to read as Markdown. Without a blank line before the closing
 * `---`, Markdown treats the metadata as a setext heading, i.e. a bogus step.
 */
export function normalizeFrontMatter(markdown: string): string {
  return markdown
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .replace(FRONT_MATTER, (match, open: string, body: string, close: string) =>
      /^\s*id[ \t]*:/im.test(body) ? `${open}${body}\n\n${close}` : match,
    );
}

function createMarkdownIt() {
  // goldmark as configured by claat: CommonMark + tables, with raw HTML allowed.
  const parser = new MarkdownIt('commonmark', { html: true }).enable('table');

  // A block rule, so that import lines inside code fences are left alone.
  parser.block.ruler.before(
    'fence',
    'codelab_import',
    (state, startLine, _endLine, silent) => {
      const line = state.src.slice(state.bMarks[startLine], state.eMarks[startLine]);
      const url = IMPORT_LINE.exec(line)?.[1];
      if (url === undefined) return false;
      if (silent) return true;
      const token = state.push('html_block', '', 0);
      // The pattern excludes `>`, so the URL cannot close the comment.
      token.content = `<!--${IMPORT_COMMENT_PREFIX}${url}-->\n`;
      token.map = [startLine, startLine + 1];
      state.line = startLine + 1;
      return true;
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] },
  );

  // claat reads only the language, i.e. the first word, so these extras are safe to write.
  parser.core.ruler.after('block', 'codelab_code_options', (state) => {
    for (const token of state.tokens) {
      if (token.type !== 'fence') continue;
      const options = /^\s*\S+\s+(.+)$/.exec(token.info)?.[1] ?? '';
      const filename = /(?:^|\s)title="([^"]+)"/.exec(options)?.[1];
      const lines = /(?:^|\s)\{([\d,\s-]+)\}/.exec(options)?.[1];
      if (filename) token.attrSet(FILENAME_ATTRIBUTE, filename);
      if (lines) token.attrSet(LINES_ATTRIBUTE, lines);
    }
  });

  parser.core.ruler.after('inline', 'codelab_typography', (state) => {
    for (const block of state.tokens) {
      let inAutolink = false;
      for (const token of block.children ?? []) {
        if (token.type === 'link_open') inAutolink = token.info === 'auto';
        else if (token.type === 'link_close') inAutolink = false;
        else if (token.type === 'text' && !inAutolink) {
          token.content = token.content.replace(
            /---|--|<<|>>/g,
            (match) => TYPOGRAPHY.get(match) ?? match,
          );
        }
      }
    }
  });

  return parser;
}
