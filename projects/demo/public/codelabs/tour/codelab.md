---
id: tour
author: ngx-codelabs contributors
summary: Every kind of content that ngx-codelabs can show.
categories: demo
status: Published
---

# Feature tour

## Text, lists and callouts
Duration: 2

This step is **plain Markdown** with *emphasis*, `inline code` and [a link](https://angular.dev).

### What you'll learn
- How text and lists look
- How callouts look
  - including nested lists

### Callouts

Positive
: The short form that older codelabs use.

> aside negative
> The blockquote form, with **bold** text.

## Code
Duration: 3

Copy this component:

```ts
@Component({
  selector: 'app-counter',
  template: `<button (click)="add()">{{ count() }}</button>`,
})
export class Counter {
  readonly count = signal(0);
  add() {
    this.count.update((n) => n + 1);
  }
}
```

Then run it:

```console
npx ng serve
```

<button>[Download the source](https://github.com/angular/angular)</button>

## Tables, questions and embeds
Duration: 1:30

| Package | Purpose |
|---|---|
| `core` | Parses Markdown |
| `viewer` | Shows the result |

<form>
<name>How well do you know Angular?</name>
<input value="New to it">
<input value="Use it at work">
</form>

An embedded page:

![https://angular.dev/guide/signals](signals-guide)
