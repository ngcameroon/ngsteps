# ngx-codelabs

A maintained, Angular-native successor to Google's archived [claat](https://github.com/googlecodelabs/tools) (Codelabs as a Tool). Write step-by-step codelabs in claat's Markdown format and render them as Angular components inside your own app.

> **Status:** early development. Nothing is published yet.

## Packages

| Package | Path | Purpose |
|---|---|---|
| `@ngx-codelabs/core` | `projects/ngx-codelabs/core` | claat-compatible Markdown parser and data model. Framework-agnostic. |
| `@ngx-codelabs/viewer` | `projects/ngx-codelabs/viewer` | Angular components that render a codelab. |
| `demo` | `projects/demo` | Demo and docs app (not published). |

A build-time compiler (`@ngx-codelabs/builder`) that turns `.md` files into JSON will be added later as a Node package.

## Development

Requires Node `^22.22.3 || ^24.15.0` (see `.nvmrc`).

```bash
npm install
npx ng build @ngx-codelabs/core      # build a library into dist/
npx ng build @ngx-codelabs/viewer
npx ng test @ngx-codelabs/core       # Vitest
npx ng serve demo
```

The demo uses the built libraries, so build both before serving it.

## Usage

```ts
import { Component, signal } from '@angular/core';
import { parseCodelab } from '@ngx-codelabs/core';
import { CodelabViewer } from '@ngx-codelabs/viewer';

@Component({
  selector: 'app-lab',
  imports: [CodelabViewer],
  template: `<cl-codelab-viewer [codelab]="codelab" [(step)]="step" assetBaseUrl="/codelabs/my-lab" />`,
})
export class Lab {
  codelab = parseCodelab(markdown);
  step = signal(0);
}
```

Colours and fonts can be changed with CSS custom properties such as `--cl-primary`; see
[codelab-viewer.css](projects/ngx-codelabs/viewer/src/lib/codelab-viewer.css) for the full list.

## Docs

- [How claat's parser works](docs/claat-parser-map.md): the compatibility spec for `@ngx-codelabs/core`
- [Feature: documentation side pane](docs/features/docs-side-pane.md) (deferred until after launch)

## Licence

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
