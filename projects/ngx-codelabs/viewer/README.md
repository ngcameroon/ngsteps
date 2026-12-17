# @ngx-codelabs/viewer

Shows a codelab in your Angular app, one step at a time. It remembers the reader's place, works with
the keyboard and on phones, and follows your colours. Part of
[ngSteps](https://github.com/ngcameroon/ngsteps).

> Not on npm yet.

## Usage

```ts
import { Component } from '@angular/core';
import { parseCodelab } from '@ngx-codelabs/core';
import { CodelabViewer, StepQueryParam } from '@ngx-codelabs/viewer';

@Component({
  selector: 'app-lab',
  imports: [CodelabViewer, StepQueryParam],
  template: `
    <cl-codelab-viewer
      [codelab]="codelab"
      assetBaseUrl="/my-lab"
      stepQueryParam
      persistProgress
    />
  `,
})
export class Lab {
  // The text of your Markdown file.
  codelab = parseCodelab(markdown);
}
```

- `stepQueryParam` (optional) keeps the step in the URL as `?step=2`. Needs the Angular router.
- `persistProgress` (optional) remembers the reader's place and finished steps in `localStorage`.
  Provide your own `ProgressStore` to save them elsewhere.
- `[trackProgress]="false"` (optional) never marks steps as done, for a preview.

The viewer fills the window. To put it under your own header, give its container a height and set
`--cl-height: 100%` on it.

### Colours and fonts

The viewer is black and white by default. Every shade follows one colour, so this is usually all
you need to match your brand:

```css
:root {
  color-scheme: light dark;
  --cl-primary: light-dark(#1a56c4, #8fb5ff);
  --cl-on-primary: light-dark(#ffffff, #0d1b36); /* text on buttons */
  --cl-font: 'Your Font', sans-serif;
  --cl-code-font: 'Your Code Font', monospace;
}
```

Pick a primary colour that is readable as text on the page background. The viewer downloads no
fonts and uses the system font by default; ngSteps uses
[Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/). Single shades can be changed
too; see [codelab-viewer.css](https://github.com/ngcameroon/ngsteps/blob/main/projects/ngx-codelabs/viewer/src/lib/viewer/codelab-viewer.css) for the list.

### Code blocks

A code block can name its file and emphasise lines. claat ignores both.

````md
```ts title="src/app/counter.ts" {3,8-10}
```
````

Code is coloured with [Shiki](https://shiki.style), which the browser downloads only when a step
has code. Provide your own `CodeHighlighter` to use something else.
