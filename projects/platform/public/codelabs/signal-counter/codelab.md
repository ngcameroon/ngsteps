---
id: signal-counter
author: ngSteps team
summary: Build a small counter and learn how Angular keeps the page up to date.
categories: signals
status: Published
---

# Build a counter with signals

## What you'll build
Duration: 1

A counter with three buttons that tells you whether its number is odd or even. It is small, but it uses the ideas behind every Angular app.

### What you'll learn

- How to create an Angular project
- How to keep a value in a **signal**
- How to run code when someone clicks a button
- How to work out one value from another with `computed`

### What you need

- [Node.js](https://nodejs.org), the latest LTS version
- A code editor, such as VS Code
- Some HTML and JavaScript. You don't need to know Angular.

## Create the project
Duration: 4

Open a terminal and create a new Angular app:

```console
npx @angular/cli@22 new counter --defaults
```

This makes a folder called `counter` and installs what the app needs. When it finishes, start the app:

```console
cd counter
npm start
```

Open [http://localhost:4200](http://localhost:4200). You should see Angular's welcome page.

Positive
: Leave this terminal running. The page updates by itself each time you save a file.

## Show a number
Duration: 4

Open `src/app/app.ts` and replace everything in it with this:

```ts title="src/app/app.ts" {5,9}
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `<p>Count: {{ count() }}</p>`,
})
export class App {
  // A signal holds a value and tells Angular when it changes.
  protected readonly count = signal(0);
}
```

Save the file. The page now says **Count: 0**.

Two things to notice:

1. `signal(0)` creates a signal that starts at `0`.
2. `count()`, with brackets, **reads** the value. The double curly braces put it on the page.

Negative
: If you forget the brackets and write `count`, you won't see the number. Always call a signal to read it.

## Make the buttons work
Duration: 4

Add three buttons, and a method for each thing they do:

```ts title="src/app/app.ts" {7-9,15-21}
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <p>Count: {{ count() }}</p>
    <button type="button" (click)="change(-1)">Take away 1</button>
    <button type="button" (click)="change(1)">Add 1</button>
    <button type="button" (click)="reset()">Reset</button>
  `,
})
export class App {
  protected readonly count = signal(0);

  protected change(amount: number): void {
    this.count.update((count) => count + amount);
  }

  protected reset(): void {
    this.count.set(0);
  }
}
```

Click the buttons and watch the number change.

- `(click)` runs your code when the button is clicked.
- `update` works out the new value from the old one.
- `set` replaces the value, whatever it was before.

## Work out a second value
Duration: 4

Is the number odd or even? You could store that in another signal, but then you would have to remember to change both. `computed` does it for you:

```ts title="src/app/app.ts" {1,6,14}
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <p>Count: {{ count() }} ({{ parity() }})</p>
    <button type="button" (click)="change(-1)">Take away 1</button>
    <button type="button" (click)="change(1)">Add 1</button>
    <button type="button" (click)="reset()">Reset</button>
  `,
})
export class App {
  protected readonly count = signal(0);
  protected readonly parity = computed(() => (this.count() % 2 === 0 ? 'even' : 'odd'));

  protected change(amount: number): void {
    this.count.update((count) => count + amount);
  }

  protected reset(): void {
    this.count.set(0);
  }
}
```

Click **Add 1** a few times. The word changes with the number, and you never had to update it yourself.

## What you've learned
Duration: 1

You built a working Angular app, and you now know how to:

- keep a value in a `signal`, and read it with brackets
- change it with `set` and `update`
- work out other values with `computed`

### Try it yourself

1. Stop the count from going below zero.
2. Add a button that doubles the number.

### Read more

- [Signals](https://angular.dev/guide/signals) in the Angular guide
