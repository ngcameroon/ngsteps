# ngSteps

**Learn Angular by building.** ngSteps is a free platform with step-by-step codelabs, written by
Angular developers and sorted by level and topic. Pick one, follow the steps, and finish with
something that works.

It is made by [Angular Cameroon](https://www.ngcameroon.com).

> **Status:** being built. The site is not online yet, and the packages are not on npm yet.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png" />
  <img src="docs/images/home-light.png" alt="The ngSteps home page: Build your first Angular app in 18 minutes, next to an app that visitors can build on the page." />
</picture>

## What it does

- **For learners:** one step at a time, with the code to copy and the time it takes. Their place is
  remembered. No account needed.
- **For creators:** sign in, write in a visual editor with a live preview, or import a Markdown file.
  Then send the codelab for review.
- **For reviewers:** read each codelab like a learner would, then publish it or send it back with
  comments.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lesson-dark.png" />
  <img src="docs/images/lesson-light.png" alt="A lesson: the list of steps on the left, and the current step with its code on the right." />
</picture>

## Run it on your computer

You need Node `^22.22.3 || ^24.15.0` (see [.nvmrc](.nvmrc)).

```bash
npm install
npx ng build @ngx-codelabs/core
npx ng build @ngx-codelabs/viewer
npx ng serve platform
```

Open http://localhost:4200. The site uses the two packages, so build them first, in this order.

Codelabs that creators published, and the writing area at `/write`, also need Firebase's emulators.
Those need Java. Start them in a second terminal:

```bash
npm run emulators
```

The [development guide](docs/development.md) explains how to review, test, and use your own Firebase
project.

## What is in this repository

| Part | Where | What it is |
|---|---|---|
| **ngSteps** | [projects/platform](projects/platform) | The site. Angular, [Spartan](https://spartan.ng), Tailwind and Firebase |
| **@ngx-codelabs/core** | [projects/ngx-codelabs/core](projects/ngx-codelabs/core) | Reads codelabs written in Markdown. Works without Angular |
| **@ngx-codelabs/viewer** | [projects/ngx-codelabs/viewer](projects/ngx-codelabs/viewer) | Shows a codelab in any Angular app |

The packages read the Markdown format of [claat](https://github.com/googlecodelabs/tools), Google's
archived tool for codelabs. You can use them in your own app, without the rest of ngSteps.

## Learn more

- [Development guide](docs/development.md)
- [What ngSteps is, and what we decided](docs/platform.md)
- [Launch plan](docs/launch-plan.md)
- [The design concept: the next line](docs/design.md)
- [How claat reads Markdown](docs/claat-parser-map.md), which `@ngx-codelabs/core` follows

Found a problem or have an idea? [Open an issue](https://github.com/ngcameroon/ngsteps/issues).

## Licence

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). This project is not affiliated with or
endorsed by Google.
