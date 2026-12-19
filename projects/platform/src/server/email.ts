import { SITE_NAME, SITE_URL } from '../app/site';

/** What a reviewer decided. */
export type Outcome = 'published' | 'changes' | 'unpublished';

export interface Email {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

/** What an email says. Its HTML and its plain text are both made from this. */
interface Message {
  readonly heading: string;
  readonly intro: string;
  /** What happened so far, and as the last one what is next. See docs/design.md. */
  readonly lines: readonly [string, string, string];
  readonly action: { readonly label: string; readonly url: string };
  readonly closing: string;
}

const WHY = 'You get this email because you sent a codelab for review. Questions? Just reply.';

/** A title can be anything that its creator typed. */
const oneLine = (text: unknown) =>
  String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);

export function reviewEmail(
  to: string,
  outcome: Outcome,
  title: string,
  draftId: string,
  address = '',
): Email {
  const name = oneLine(title) ? `“${oneLine(title)}”` : 'Your codelab';
  const editor = `${SITE_URL}/write/${encodeURIComponent(draftId)}`;
  const messages: Record<Outcome, Message> = {
    published: {
      heading: `${name} is published`,
      intro: 'A reviewer followed your codelab and put it on the site. Thank you for writing it.',
      lines: ['You wrote it', 'A reviewer followed it', 'Everyone can learn from it'],
      action: {
        label: 'See your codelab',
        url: `${SITE_URL}/codelabs/${encodeURIComponent(address)}`,
      },
      closing: 'Share the link with someone who is learning Angular.',
    },
    changes: {
      heading: `${name} needs a few changes`,
      intro: 'A reviewer read your codelab and left comments for you.',
      lines: ['You wrote it', 'A reviewer left comments', 'You make the changes'],
      action: { label: 'Read the comments', url: editor },
      closing: 'When you are done, send it for review again.',
    },
    unpublished: {
      heading: `${name} was taken off the site`,
      intro: 'It is a draft again, with everything you wrote. The reviewer left a comment for you.',
      lines: ['It was on the site', 'A reviewer took it off', 'You read why, and change it'],
      action: { label: 'Read the reason', url: editor },
      closing: 'When you are done, send it for review again.',
    },
  };
  const message = messages[outcome];
  return { to, subject: message.heading, text: toText(message), html: toHtml(message) };
}

function toText({ heading, intro, lines, action, closing }: Message): string {
  const steps = lines.map((line, i) => `${'  '.repeat(i)}${i === 2 ? '> ' : '- '}${line}`);
  return [
    heading,
    intro,
    steps.join('\n'),
    `${action.label}:\n${action.url}`,
    closing,
    `--\n${SITE_NAME}, by Angular Cameroon\n${SITE_URL}\n${WHY}`,
  ].join('\n\n');
}

const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const FONT = `font-family:'Atkinson Hyperlegible Next','Atkinson Hyperlegible',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;`;
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

/** The logo, from table cells, because many mail apps do not show pictures at first. */
const LOGO = [
  { indent: 0, width: 9, look: 'background-color:#919191;', name: 'soft' },
  { indent: 5, width: 9, look: 'background-color:#919191;', name: 'soft' },
  { indent: 9, width: 11, look: 'background-color:#0a0a0a;', name: 'solid' },
]
  .map(
    ({ indent, width, look, name }, i) =>
      `<div class="${name}" style="${look}width:${width}px;height:4px;margin:${i ? 3 : 0}px 0 0 ${indent}px;font-size:0;line-height:0;">&nbsp;</div>`,
  )
  .join('');

// Mail apps need tables and inline styles. The colours are those of styles.css. Classes are only
// for dark mode and phones, in the apps that support it.
function toHtml({ heading, intro, lines, action, closing }: Message): string {
  const steps = lines
    .map((line, i) => {
      const next = i === lines.length - 1;
      return (
        `<tr><td class="${next ? 'next' : 'quiet'}" style="padding:12px 16px 12px ${16 + i * 24}px;font-size:16px;line-height:24px;` +
        (next
          ? 'background-color:#f5f5f5;border-left:3px solid #171717;color:#0a0a0a;font-weight:bold;'
          : 'border-left:3px solid #ffffff;color:#636363;') +
        `">${escape(line)}</td></tr>`
      );
    })
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escape(heading)}</title>
<style>
:root { color-scheme: light dark; }
@media (max-width: 600px) {
  .page { padding: 28px 20px !important; }
  .heading { font-size: 28px !important; line-height: 32px !important; }
}
@media (prefers-color-scheme: dark) {
  .back { background-color: #0a0a0a !important; }
  .strong { color: #fafafa !important; }
  .quiet { color: #a1a1a1 !important; border-color: #0a0a0a !important; }
  .next { background-color: #262626 !important; border-color: #e5e5e5 !important; color: #fafafa !important; }
  .button { background-color: #e5e5e5 !important; }
  .button a { color: #171717 !important; }
  .foot { border-color: #2e2e2e !important; }
  .soft { background-color: #767676 !important; }
  .solid { background-color: #fafafa !important; }
}
</style>
</head>
<body class="back" style="margin:0;padding:0;background-color:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;">${escape(intro)}</div>
<table ${TABLE} width="100%" class="back" style="background-color:#ffffff;"><tr><td>
<!--[if mso]><table ${TABLE} width="600"><tr><td><![endif]-->
<table ${TABLE} width="100%" style="max-width:600px;"><tr><td class="page" align="left" style="padding:40px 32px;${FONT}">
<table ${TABLE}><tr>
<td width="20" valign="middle">${LOGO}</td>
<td valign="middle" style="padding-left:10px;${FONT}font-size:18px;line-height:24px;font-weight:bold;"><a href="${SITE_URL}" class="strong" style="color:#0a0a0a;text-decoration:none;">${SITE_NAME}</a></td>
</tr></table>
<h1 class="heading strong" style="margin:40px 0 0;font-size:36px;line-height:40px;font-weight:bold;letter-spacing:-0.03em;color:#0a0a0a;word-break:break-word;">${escape(heading)}</h1>
<p class="quiet" style="margin:16px 0 0;font-size:18px;line-height:28px;color:#636363;">${escape(intro)}</p>
<table ${TABLE} width="100%" style="margin:32px 0 0;${FONT}">
${steps}
</table>
<table ${TABLE} style="margin:32px 0 0;"><tr><td class="button" bgcolor="#171717" style="background-color:#171717;border-radius:8px;"><a href="${escape(action.url)}" style="display:inline-block;padding:14px 24px;${FONT}font-size:16px;line-height:20px;font-weight:bold;color:#fafafa;text-decoration:none;">${escape(action.label)}</a></td></tr></table>
<p class="strong" style="margin:24px 0 0;font-size:16px;line-height:24px;color:#0a0a0a;">${escape(closing)}</p>
<table ${TABLE} width="100%" style="margin:48px 0 0;"><tr><td class="foot quiet" style="border-top:1px solid #e5e5e5;padding:20px 0 0;${FONT}font-size:14px;line-height:22px;color:#636363;">
${SITE_NAME} is free, and made by <a href="https://www.ngcameroon.com" class="strong" style="color:#0a0a0a;">Angular Cameroon</a>.<br>
${WHY}<br>
<a href="${SITE_URL}/privacy" class="strong" style="color:#0a0a0a;">Privacy policy</a>
</td></tr></table>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;
}
