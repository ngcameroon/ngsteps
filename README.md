# ngx-codelabs

A maintained, Angular-native successor to Google's archived [claat](https://github.com/googlecodelabs/tools) (Codelabs as a Tool). Write step-by-step codelabs in claat's Markdown format and render them as Angular components inside your own app.

> **Status:** early development. Nothing is published yet.

## Packages

| Package | Path | Purpose |
|---|---|---|
| `@ngx-codelabs/core` | `projects/ngx-codelabs/core` | claat-compatible Markdown parser and data model. Framework-agnostic. |
| `@ngx-codelabs/viewer` | `projects/ngx-codelabs/viewer` | Angular components that render a codelab. |
| `platform` | `projects/platform` | **ngSteps**, the learning platform by [Angular Cameroon](https://www.ngcameroon.com): a searchable catalogue of codelabs. Uses the two packages above and [Spartan](https://spartan.ng). |

A build-time compiler (`@ngx-codelabs/builder`) that turns `.md` files into JSON will be added later as a Node package.

## Development

Requires Node `^22.22.3 || ^24.15.0` (see `.nvmrc`).

```bash
npm install
npx ng build @ngx-codelabs/core      # build a library into dist/
npx ng build @ngx-codelabs/viewer
npx ng test @ngx-codelabs/core       # Vitest
npx ng serve platform
```

The platform uses the built libraries, so build both before serving it. See
[docs/platform.md](docs/platform.md) for what it is and where it is going.

### The writing area

Creators sign in at `/write`, through Firebase, and write there one step at a time. The editor is [Tiptap](https://tiptap.dev), but what is saved is Markdown.
Text that the editor cannot show without losing something is edited as Markdown. While developing, the
app uses Firebase's emulators (see [firebase-config.ts](projects/platform/src/app/firebase-config.ts)), which
keep pretend accounts and codelabs on your own computer. Start it in a second terminal:

```bash
npm run emulators
```

The emulator forgets everything when it stops. It needs Java.

Reviewers read what creators send, at `/write/review`, then publish it or send it back with
comments. To become one on the emulator, sign in once, then run:

```bash
npm run emulators:reviewer
```

On the real project, add reviewers in the Firebase console. Copy the person's **User UID** from
Authentication, then make a document with that ID in the Firestore collection `reviewers`. It can be
empty.

Published codelabs are read from Firestore's web address, so that learners do not download Firebase.

Who may read and change what is decided by [firestore.rules](firestore.rules). Run
`npm run test:rules` after changing them. `npm run deploy:rules` puts them online. Before the
first time, sign in with `npx firebase-tools@16 login`, choose your project with
`npx firebase-tools@16 use --add`, and create the database in the Firebase console.

### Your own Firebase project

The emulators are used unless a build is given a real project. Copy `.env.example` to `.env.local`
and fill it in, then run `npm run build:platform`, or `npm run serve:production` to try it on your
computer. On a host, set the environment variable `FIREBASE_WEBAPP_CONFIG` instead.

### Search engines and shared links

The pages that learners see are made on a server (`src/server.ts`), so that search engines can read
them. The server also draws the picture of each shared link at `/previews/<codelab>.png`, and lists
every step in `/sitemap.xml`. The writing area only runs in the browser. `ng serve` does all of this
too. To try the finished server:

```bash
npm run build:platform
npm run serve:ssr:platform
```

The server only answers for the addresses in `allowedHosts` in [angular.json](angular.json). Add an
address there, or in the environment variable `NG_ALLOWED_HOSTS`, when the site moves.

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
      assetBaseUrl="/codelabs/my-lab"
      stepQueryParam
      persistProgress
    />
  `,
})
export class Lab {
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
fonts and uses the system font by default; the platform uses
[Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/). Single shades can be changed
too; see [codelab-viewer.css](projects/ngx-codelabs/viewer/src/lib/viewer/codelab-viewer.css) for the list.

### Code blocks

A code block can name its file and emphasise lines. claat ignores both.

````md
```ts title="src/app/counter.ts" {3,8-10}
```
````

Code is coloured with [Shiki](https://shiki.style), which the browser downloads only when a step
has code. Provide your own `CodeHighlighter` to use something else.

## Docs

- [How claat's parser works](docs/claat-parser-map.md): the compatibility spec for `@ngx-codelabs/core`
- [Design concept: the next line](docs/design.md)
- [Feature: documentation side pane](docs/features/docs-side-pane.md) (planned before the first release)

## Licence

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
