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

### Work through a list

1. Open the **Steps** panel.
2. Pick any step, for example `Code`.
   - Finished steps have a tick.
   - The current step has a blue edge.
3. Come back here.

![A step with code, shown in the viewer](img/viewer.png "Click a large screenshot to see it at full size.")

### Callouts

Positive
: The short form that older codelabs use.

> aside negative
> **Caution:** Authors can write their own label, and it replaces the default one.

## Code
Duration: 3

Copy this component:

```ts title="src/app/counter.ts" {3,8}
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

Show the total in a template:

```html title="src/app/cart.html"
@if (items().length > 0) {
  <p class="total">{{ total() | currency }}</p>
} @else {
  <p>Your cart is empty.</p>
}
```

Then run it:

```console
npx ng serve
```

<button>[Download the source](https://github.com/angular/angular)</button>

## Tables, questions and embeds
Duration: 1:30

| Package | Purpose | Needs Angular |
|---|---|---|
| `@ngx-codelabs/core` | Turns Markdown into a codelab | No |
| `@ngx-codelabs/viewer` | Shows the codelab, one step at a time | Yes |

<form>
<name>How well do you know Angular?</name>
<input value="New to it">
<input value="Use it at work">
</form>

An embedded page:

![https://angular.dev/guide/signals](signals-guide)
