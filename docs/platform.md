# ngSteps, the platform

Status: **agreed, being built** (2026-12-16)

## In one sentence

A free place to learn Angular by building real things, through step-by-step codelabs written by
Angular experts and sorted by topic and level.

## Who it is for

- **Learners** find a codelab that fits their level, follow it, and end up with something that works.
- **Creators** (Google Developer Experts and other experienced Angular developers) write codelabs
  and get a public profile that credits their work.
- **Reviewers** check each codelab before it goes live, and flag ones that have gone out of date.

## How it is organised

| Part | Example |
|---|---|
| Level | Beginner, Intermediate, Advanced |
| Topic | Signals, Forms, Routing, Testing, SSR, Accessibility |
| Works with | Firebase, Tailwind, NgRx, Spartan, a REST API |
| Learning path | "Your first Angular app": several codelabs in order |
| Freshness | Angular version it was written for, and when it was last checked |

## Pages

1. Home: what this is, where to start, featured paths
2. Catalogue: search and filters
3. About a codelab: what you will build, what you need first, time, level, author
4. The codelab itself: the viewer we have
5. Learning path
6. Creator profile
7. How to write a codelab
8. For creators: sign in, my codelabs, editor with live preview, send for review
9. For reviewers: waiting list, approve or ask for changes

## What already exists

| Place | What it does well | What it leaves open |
|---|---|---|
| [Google Codelabs](https://codelabs.developers.google.com/) | The format; filters by topic, product and event | No level filter. Searching "angular" listed one codelab (2026-12-16) |
| [angular.dev tutorials](https://angular.dev/tutorials) | Official, runs in the browser | A few core topics; not community written |
| [Angular Challenges](https://angular-challenges.vercel.app/) | 62 community exercises, shared solutions, leaderboard | Problems to solve, not guided lessons |
| [Microsoft Learn](https://learn.microsoft.com/training/) | Filters by level, role and product; modules grouped into paths | Microsoft products |
| [freeCodeCamp](https://www.freecodecamp.org/news/how-to-write-for-freecodecamp/) | Writers apply, pitch, then editors review | Articles on everything |
| [Exercism](https://github.com/exercism) | Free, open source, lessons kept on GitHub, volunteer mentors | Programming languages, not frameworks |

## Parts already built

`@ngx-codelabs/core` reads the codelabs and `@ngx-codelabs/viewer` shows them. The platform app
replaces the demo app.

## Decisions (2026-12-16)

1. Creators write in an editor on the site. That needs accounts, a database and a review step
   before launch.
2. The platform is called **ngSteps** (final, 2026-12-17). It is a product of
   [Angular Cameroon](https://www.ngcameroon.com) and will be at `steps.ngcameroon.com`.
3. The look is black and white, in the shadcn/Spartan style, and the app is built with Spartan.
4. The installable extras (Spartan and Optimus versions of the viewer, `ng add`) come after the
   platform launches.
5. Accounts and codelabs are stored in Firebase, through AngularFire (2026-12-17).
6. Anyone who signs in can write a draft. Nothing is published until a reviewer approves it.
7. A reviewer publishes a codelab as it is, or sends it back with comments. Reviewers cannot change
   the text. A published codelab stays online while its creator works on a new version (2026-12-17).
8. Creators can unpublish their own codelabs, and reviewers any codelab, with a reason. The text goes
   back to its creator as a draft (2026-12-17).
