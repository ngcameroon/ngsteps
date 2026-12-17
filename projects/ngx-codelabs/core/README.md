# @ngx-codelabs/core

Reads codelabs written in the Markdown format of Google's archived
[claat](https://github.com/googlecodelabs/tools), and turns them into plain objects. It does not need
Angular. Part of [ngSteps](https://github.com/ngcameroon/ngsteps).

> Not on npm yet.

```ts
import { parseCodelab } from '@ngx-codelabs/core';

const codelab = parseCodelab(`id: my-lab
author: Ada

# My codelab

## The first step
Duration: 2

Open a terminal.
`);

codelab.title; // 'My codelab'
codelab.steps[0].durationMinutes; // 2
```

To show the result in an Angular app, use
[@ngx-codelabs/viewer](https://github.com/ngcameroon/ngsteps/tree/main/projects/ngx-codelabs/viewer).

[How claat reads Markdown](https://github.com/ngcameroon/ngsteps/blob/main/docs/claat-parser-map.md)
describes what this package follows, and where it differs.
