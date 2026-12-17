import { Resvg, initWasm } from '@resvg/resvg-wasm';
import wasm from '@resvg/resvg-wasm/index_bg.wasm';
import { LEVEL_LABELS, totalMinutes, type CodelabSummary } from '../app/catalogue/codelab-summary';
import { SITE_NAME } from '../app/site';
import regularExt from './fonts/atkinson-latin-ext-400.ttf';
import boldExt from './fonts/atkinson-latin-ext-700.ttf';
import regular from './fonts/atkinson-latin-400.ttf';
import bold from './fonts/atkinson-latin-700.ttf';

const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 72;
/** The stairs stay below the text. */
const STAIRS = { lowest: 40, highest: 180 };
const FAMILY = 'Atkinson Hyperlegible Next';

export interface Preview {
  readonly title: string;
  readonly details: string;
  readonly stepMinutes: readonly number[];
}

export const SITE_PREVIEW: Preview = {
  title: 'Learn Angular by building',
  details: 'Free step-by-step codelabs, from Angular Cameroon',
  stepMinutes: [1, 2, 3, 4, 5, 6],
};

export function toPreview(codelab: CodelabSummary): Preview {
  const { stepMinutes, level, author } = codelab;
  const steps = stepMinutes.length === 1 ? '1 step' : `${stepMinutes.length} steps`;
  return {
    title: codelab.title,
    details: `${LEVEL_LABELS[level]}, ${steps}, ${totalMinutes(codelab)} min. By ${author}`,
    stepMinutes,
  };
}

let ready: Promise<void> | undefined;

/** The picture that chat apps and social networks show next to a link. They do not accept SVG. */
export async function drawPreview(preview: Preview): Promise<Uint8Array> {
  await (ready ??= initWasm(wasm));
  return render(toSvg(preview)).render().asPng();
}

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const text = (content: string, size: number, rest = '') =>
  `<text font-family="${FAMILY}" font-size="${size}" ${rest}>${escape(content)}</text>`;

const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}">${content}</svg>`;

function render(source: string) {
  return new Resvg(source, {
    font: { fontBuffers: [regular, bold, regularExt, boldExt], defaultFontFamily: FAMILY },
  });
}

/** Breaks the text into lines that fit. A word that is too long gets a line of its own. */
function wrap(content: string, size: number): string[] {
  const fits = (line: string) =>
    (render(svg(text(line, size, 'font-weight="700"'))).getBBox()?.width ?? 0) <=
    WIDTH - 2 * MARGIN;
  const lines: string[] = [];
  for (const word of content.split(/\s+/).filter(Boolean)) {
    const longer = `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && fits(longer)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

function toSvg({ title, details, stepMinutes }: Preview): string {
  // As large as possible. Titles have at most 100 characters, so the last size always fits.
  const sizes = [92, 76, 60, 48];
  let size = sizes[0];
  let lines: string[] = [];
  for (size of sizes) {
    lines = wrap(title, size);
    if (lines.length * size <= 190) break;
  }

  const grid = [
    ...Array.from({ length: 21 }, (_, i) => `M${(i + 1) * 56} 0V${HEIGHT}`),
    ...Array.from({ length: 11 }, (_, i) => `M0 ${(i + 1) * 56}H${WIDTH}`),
  ].join('');

  return svg(
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/>` +
      `<path d="${grid}" stroke="#f2f2f2" stroke-width="2"/>` +
      drawStairs(stepMinutes) +
      // The logo.
      `<g transform="translate(${MARGIN - 4} 52) scale(2)" fill="none" stroke="#171717" stroke-width="4">` +
      `<path d="M2 5h9M6.5 12h9" opacity=".45"/><path d="M11 19h11"/></g>` +
      text(SITE_NAME, 40, `x="${MARGIN + 58}" y="90" font-weight="700" fill="#171717"`) +
      lines
        .map((line, i) =>
          text(
            line,
            size,
            `x="${MARGIN}" y="${150 + size * (i + 0.85) * 1.04}" font-weight="700" fill="#171717" letter-spacing="-1.5"`,
          ),
        )
        .join('') +
      text(
        details,
        32,
        `x="${MARGIN}" y="${150 + size * lines.length * 1.04 + 50}" fill="#525252"`,
      ),
  );
}

/** Like the covers on the site: a stair for each step, as wide as the step is long. */
function drawStairs(stepMinutes: readonly number[]): string {
  const widths = stepMinutes.map((minutes) => Math.max(minutes, 1));
  const unit = WIDTH / widths.reduce((sum, width) => sum + width, 0);
  const last = Math.max(widths.length - 1, 1);
  let x = 0;
  return widths
    .map((width, i) => {
      const height = STAIRS.lowest + ((STAIRS.highest - STAIRS.lowest) * i) / last;
      const grey = Math.round(245 - (245 - 23) * (i / last) ** 1.6);
      const y = HEIGHT - height;
      const stair =
        `<rect x="${x}" y="${y}" width="${width * unit}" height="${height}" fill="rgb(${grey},${grey},${grey})"/>` +
        `<rect x="${x}" y="${y}" width="${width * unit}" height="4" fill="#171717"/>`;
      x += width * unit;
      return stair;
    })
    .join('');
}
