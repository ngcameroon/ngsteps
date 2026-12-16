import { Service } from '@angular/core';
import type { HighlighterCore, LanguageInput } from '@shikijs/core';

/** A piece of code in one colour. */
export interface CodeToken {
  text: string;
  /** CSS colour on a light background. */
  light?: string;
  /** CSS colour on a dark background. */
  dark?: string;
}

export type CodeLine = readonly CodeToken[];

interface Language {
  /** Name of the Shiki grammar. */
  grammar: string;
  load: LanguageInput;
}

const angularTs: Language = {
  grammar: 'angular-ts',
  load: () => import('@shikijs/langs/angular-ts'),
};
const angularHtml: Language = {
  grammar: 'angular-html',
  load: () => import('@shikijs/langs/angular-html'),
};
const javascript: Language = {
  grammar: 'javascript',
  load: () => import('@shikijs/langs/javascript'),
};
const shell: Language = {
  grammar: 'shellscript',
  load: () => import('@shikijs/langs/shellscript'),
};
const yaml: Language = { grammar: 'yaml', load: () => import('@shikijs/langs/yaml') };
const python: Language = { grammar: 'python', load: () => import('@shikijs/langs/python') };
const kotlin: Language = { grammar: 'kotlin', load: () => import('@shikijs/langs/kotlin') };
const docker: Language = { grammar: 'docker', load: () => import('@shikijs/langs/docker') };
const markdown: Language = { grammar: 'markdown', load: () => import('@shikijs/langs/markdown') };

/**
 * Grammars by the language names that authors write. Each is a separate download, fetched only
 * when a codelab uses it. TypeScript and HTML use Angular's grammars, which also understand
 * plain TypeScript and HTML.
 */
const LANGUAGES = new Map<string, Language>([
  ['ts', angularTs],
  ['typescript', angularTs],
  ['angular-ts', angularTs],
  ['html', angularHtml],
  ['angular-html', angularHtml],
  ['js', javascript],
  ['javascript', javascript],
  ['tsx', { grammar: 'tsx', load: () => import('@shikijs/langs/tsx') }],
  ['jsx', { grammar: 'jsx', load: () => import('@shikijs/langs/jsx') }],
  ['css', { grammar: 'css', load: () => import('@shikijs/langs/css') }],
  ['scss', { grammar: 'scss', load: () => import('@shikijs/langs/scss') }],
  ['json', { grammar: 'json', load: () => import('@shikijs/langs/json') }],
  ['bash', shell],
  ['sh', shell],
  ['shell', shell],
  ['powershell', { grammar: 'powershell', load: () => import('@shikijs/langs/powershell') }],
  ['yaml', yaml],
  ['yml', yaml],
  ['diff', { grammar: 'diff', load: () => import('@shikijs/langs/diff') }],
  ['xml', { grammar: 'xml', load: () => import('@shikijs/langs/xml') }],
  ['md', markdown],
  ['markdown', markdown],
  ['sql', { grammar: 'sql', load: () => import('@shikijs/langs/sql') }],
  ['docker', docker],
  ['dockerfile', docker],
  ['py', python],
  ['python', python],
  ['java', { grammar: 'java', load: () => import('@shikijs/langs/java') }],
  ['kt', kotlin],
  ['kotlin', kotlin],
  ['dart', { grammar: 'dart', load: () => import('@shikijs/langs/dart') }],
  ['go', { grammar: 'go', load: () => import('@shikijs/langs/go') }],
  ['swift', { grammar: 'swift', load: () => import('@shikijs/langs/swift') }],
]);

const THEMES = { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' };

/**
 * Colours code with Shiki, which is downloaded the first time a code block needs it. Provide a
 * subclass to use another highlighter.
 */
@Service()
export class CodeHighlighter {
  private shiki: Promise<HighlighterCore> | undefined;

  /** The coloured lines, or null to show the code without colours. */
  async highlight(code: string, language: string): Promise<readonly CodeLine[] | null> {
    const entry = LANGUAGES.get(language.toLowerCase());
    if (!entry) return null;
    try {
      this.shiki ??= createShiki();
      const shiki = await this.shiki;
      await shiki.loadLanguage(entry.load);
      return shiki
        .codeToTokensWithThemes(code, { lang: entry.grammar, themes: THEMES })
        .map((line) =>
          line.map(({ content, variants }) => ({
            text: content,
            light: variants['light'].color,
            dark: variants['dark'].color,
          })),
        );
    } catch {
      // Most likely offline. Colours are optional; try again for the next block.
      this.shiki = undefined;
      return null;
    }
  }
}

async function createShiki(): Promise<HighlighterCore> {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
    import('@shikijs/core'),
    import('@shikijs/engine-javascript'),
  ]);
  return createHighlighterCore({
    themes: [
      import('@shikijs/themes/github-light-high-contrast'),
      import('@shikijs/themes/github-dark-high-contrast'),
    ],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
}
