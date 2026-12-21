---
id: reading-list
author: ngSteps team
summary: Build a reading list, and learn how Angular shows lists, reads text fields and splits a page into components.
level: beginner
categories: Components, Signals
---

# Build a reading list

## What you'll build
Duration: 1

A reading list. You type the title of a book to add it, tick it off when you have read it, and remove it when you change your mind. Above the list, it tells you how many you have read.

### What you'll learn

- How to show a list with `@for`, and a message when it is empty
- How to read what someone types in a text field
- How to change a list that is kept in a signal
- How to show something only sometimes, with `@if`
- How to make your own component, and pass data in and out of it

### What you need

- [Node.js](https://nodejs.org), the latest LTS version
- A code editor, such as VS Code
- Some HTML and JavaScript. It helps to know what a `signal` is: the codelab [Build a counter with signals](/codelabs/signal-counter) explains it in 18 minutes.

## Create the project
Duration: 3

Open a terminal and create a new Angular app:

```console
npx @angular/cli@22 new reading-list --defaults
```

When it finishes, start it:

```console
cd reading-list
npm start
```

Open [http://localhost:4200](http://localhost:4200). You should see Angular's welcome page.

Positive
: Leave this terminal running. The page updates by itself each time you save a file.

## Show a list
Duration: 4

A reading list is a list of books. Each book has a title, and either has been read or not.

Open `src/app/app.ts` and replace everything in it with this:

```ts title="src/app/app.ts" {3-7,14-18,23-26}
import { Component, signal } from '@angular/core';

interface Book {
  id: number;
  title: string;
  read: boolean;
}

@Component({
  selector: 'app-root',
  template: `
    <h1>My reading list</h1>
    <ul>
      @for (book of books(); track book.id) {
        <li>{{ book.title }}</li>
      } @empty {
        <li>No books yet.</li>
      }
    </ul>
  `,
})
export class App {
  protected readonly books = signal<Book[]>([
    { id: 1, title: 'Things Fall Apart', read: true },
    { id: 2, title: 'Half of a Yellow Sun', read: false },
  ]);
}
```

Save the file. The page shows the two titles.

- The `Book` interface says what a book looks like. TypeScript then warns you if you forget a part.
- `@for` repeats the `<li>` once for each book in the list.
- `track book.id` tells Angular how to recognise each book, so that it only changes the lines that changed.
- `@empty` is shown instead when the list has no books.

Negative
: `@for` needs `track`. Without it, the app does not build. Use something that is different for every item, such as an ID.

## Add a book
Duration: 5

Now add a text field and a button. Change the template and the class like this:

```ts title="src/app/app.ts" {13-15,30-37}
import { Component, signal } from '@angular/core';

interface Book {
  id: number;
  title: string;
  read: boolean;
}

@Component({
  selector: 'app-root',
  template: `
    <h1>My reading list</h1>
    <label for="title">Book title</label>
    <input id="title" #title (keydown.enter)="add(title)" />
    <button type="button" (click)="add(title)">Add</button>
    <ul>
      @for (book of books(); track book.id) {
        <li>{{ book.title }}</li>
      } @empty {
        <li>No books yet.</li>
      }
    </ul>
  `,
})
export class App {
  protected readonly books = signal<Book[]>([
    { id: 1, title: 'Things Fall Apart', read: true },
    { id: 2, title: 'Half of a Yellow Sun', read: false },
  ]);
  private nextId = 3;

  protected add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.books.update((books) => [...books, { id: this.nextId++, title, read: false }]);
    input.value = '';
  }
}
```

Type a title and press **Enter**, or click **Add**. The book appears at the end of the list.

- `#title` gives the text field a name in the template. `add(title)` hands the field itself to your method, which reads its `value`.
- `(keydown.enter)` runs only when the Enter key is pressed.
- `trim()` removes spaces at the start and end, so a title made only of spaces is not added.
- `nextId` gives each new book its own ID, for `track`.

Negative
: Do not write `this.books().push(...)`. The list would change, but the signal would not notice, so the page would not update. Give the signal a **new** list instead: `[...books, newBook]` copies the old books and adds one.

## Tick off and remove books
Duration: 5

Each book now gets a checkbox and a **Remove** button:

```ts title="src/app/app.ts" {18-30,36-41,57-65}
import { Component, signal } from '@angular/core';

interface Book {
  id: number;
  title: string;
  read: boolean;
}

@Component({
  selector: 'app-root',
  template: `
    <h1>My reading list</h1>
    <label for="title">Book title</label>
    <input id="title" #title (keydown.enter)="add(title)" />
    <button type="button" (click)="add(title)">Add</button>
    <ul>
      @for (book of books(); track book.id) {
        <li>
          <label>
            <input type="checkbox" [checked]="book.read" (change)="toggle(book.id)" />
            <span [class.read]="book.read">{{ book.title }}</span>
          </label>
          <button
            type="button"
            [attr.aria-label]="'Remove ' + book.title"
            (click)="remove(book.id)"
          >
            Remove
          </button>
        </li>
      } @empty {
        <li>No books yet.</li>
      }
    </ul>
  `,
  styles: `
    .read {
      color: gray;
      text-decoration: line-through;
    }
  `,
})
export class App {
  protected readonly books = signal<Book[]>([
    { id: 1, title: 'Things Fall Apart', read: true },
    { id: 2, title: 'Half of a Yellow Sun', read: false },
  ]);
  private nextId = 3;

  protected add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.books.update((books) => [...books, { id: this.nextId++, title, read: false }]);
    input.value = '';
  }

  protected toggle(id: number): void {
    this.books.update((books) =>
      books.map((book) => (book.id === id ? { ...book, read: !book.read } : book)),
    );
  }

  protected remove(id: number): void {
    this.books.update((books) => books.filter((book) => book.id !== id));
  }
}
```

Tick a book: its title is crossed out. Click **Remove**: it is gone.

- Square brackets **set** something on an element. `[checked]` ticks the box when the book is read, and `[class.read]` adds the class `read` only then.
- `map` makes a new list in which one book is replaced by a copy with `read` changed. `filter` makes a new list without one book. Both leave the old list as it was, which is what the signal needs.
- `styles` holds CSS for this component only. It does not change other parts of the app.

Positive
: Every **Remove** button looks the same, but `aria-label` gives each one a full name, such as "Remove Things Fall Apart". Screen readers read that name, so people who cannot see the page know which book each button removes.

## Count what you have read
Duration: 3

Show how many books you have read. As in the counter codelab, `computed` works it out from the list, and keeps it up to date:

```ts title="src/app/app.ts" {1,16-18,51}
import { Component, computed, signal } from '@angular/core';

interface Book {
  id: number;
  title: string;
  read: boolean;
}

@Component({
  selector: 'app-root',
  template: `
    <h1>My reading list</h1>
    <label for="title">Book title</label>
    <input id="title" #title (keydown.enter)="add(title)" />
    <button type="button" (click)="add(title)">Add</button>
    @if (books().length > 0) {
      <p>{{ readCount() }} of {{ books().length }} read</p>
    }
    <ul>
      @for (book of books(); track book.id) {
        <li>
          <label>
            <input type="checkbox" [checked]="book.read" (change)="toggle(book.id)" />
            <span [class.read]="book.read">{{ book.title }}</span>
          </label>
          <button
            type="button"
            [attr.aria-label]="'Remove ' + book.title"
            (click)="remove(book.id)"
          >
            Remove
          </button>
        </li>
      } @empty {
        <li>No books yet.</li>
      }
    </ul>
  `,
  styles: `
    .read {
      color: gray;
      text-decoration: line-through;
    }
  `,
})
export class App {
  protected readonly books = signal<Book[]>([
    { id: 1, title: 'Things Fall Apart', read: true },
    { id: 2, title: 'Half of a Yellow Sun', read: false },
  ]);
  protected readonly readCount = computed(() => this.books().filter((book) => book.read).length);
  private nextId = 3;

  protected add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.books.update((books) => [...books, { id: this.nextId++, title, read: false }]);
    input.value = '';
  }

  protected toggle(id: number): void {
    this.books.update((books) =>
      books.map((book) => (book.id === id ? { ...book, read: !book.read } : book)),
    );
  }

  protected remove(id: number): void {
    this.books.update((books) => books.filter((book) => book.id !== id));
  }
}
```

The page now says **1 of 2 read**. Tick and untick books, add and remove them: the line always matches the list.

`@if` shows the line only while there are books. Remove them all, and it disappears, leaving only "No books yet."

## Make a component for each book
Duration: 6

The template is getting long, and most of it is about one book. Move that part into a component of its own.

First, the `Book` interface is needed in two files now. Create `src/app/book.ts` and move it there:

```ts title="src/app/book.ts"
export interface Book {
  id: number;
  title: string;
  read: boolean;
}
```

Then create `src/app/book-item.ts`, with the part of the template and the styles that are about one book:

```ts title="src/app/book-item.ts"
import { Component, input, output } from '@angular/core';
import { Book } from './book';

@Component({
  selector: 'app-book-item',
  template: `
    <label>
      <input type="checkbox" [checked]="book().read" (change)="toggled.emit()" />
      <span [class.read]="book().read">{{ book().title }}</span>
    </label>
    <button type="button" [attr.aria-label]="'Remove ' + book().title" (click)="removed.emit()">
      Remove
    </button>
  `,
  styles: `
    .read {
      color: gray;
      text-decoration: line-through;
    }
  `,
})
export class BookItem {
  readonly book = input.required<Book>();
  readonly toggled = output();
  readonly removed = output();
}
```

- `input.required<Book>()` is how a book comes **in**. It is a signal too, so you read it with brackets: `book()`.
- `output()` is how the component tells the outside that something happened. `toggled.emit()` sends the news. The component does not change the list itself: the list belongs to `App`.

Finally, use the new component in `src/app/app.ts`. Import it, and replace the inside of the `<li>`. The `interface` and the `styles` are no longer needed here:

```ts title="src/app/app.ts" {2-3,7,19}
import { Component, computed, signal } from '@angular/core';
import { Book } from './book';
import { BookItem } from './book-item';

@Component({
  selector: 'app-root',
  imports: [BookItem],
  template: `
    <h1>My reading list</h1>
    <label for="title">Book title</label>
    <input id="title" #title (keydown.enter)="add(title)" />
    <button type="button" (click)="add(title)">Add</button>
    @if (books().length > 0) {
      <p>{{ readCount() }} of {{ books().length }} read</p>
    }
    <ul>
      @for (book of books(); track book.id) {
        <li>
          <app-book-item [book]="book" (toggled)="toggle(book.id)" (removed)="remove(book.id)" />
        </li>
      } @empty {
        <li>No books yet.</li>
      }
    </ul>
  `,
})
export class App {
  protected readonly books = signal<Book[]>([
    { id: 1, title: 'Things Fall Apart', read: true },
    { id: 2, title: 'Half of a Yellow Sun', read: false },
  ]);
  protected readonly readCount = computed(() => this.books().filter((book) => book.read).length);
  private nextId = 3;

  protected add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.books.update((books) => [...books, { id: this.nextId++, title, read: false }]);
    input.value = '';
  }

  protected toggle(id: number): void {
    this.books.update((books) =>
      books.map((book) => (book.id === id ? { ...book, read: !book.read } : book)),
    );
  }

  protected remove(id: number): void {
    this.books.update((books) => books.filter((book) => book.id !== id));
  }
}
```

The page looks exactly as before, and everything still works. The difference is inside: each part of the app now has one job.

- `imports: [BookItem]` lets this template use `<app-book-item>`.
- `[book]="book"` passes each book **in**, like any property in square brackets.
- `(toggled)` and `(removed)` listen to the component's outputs, like `(click)` listens to a button.

Negative
: If the page shows an error such as "'app-book-item' is not a known element", check `imports: [BookItem]`. A component can only use the components it imports.

## What you've learned
Duration: 1

You built a reading list, and you now know how to:

- show a list with `@for`, with `track`, and `@empty` when there is nothing
- read a text field through a name such as `#title`
- give a signal a new list with `[...]`, `map` and `filter`, instead of changing the old one
- show something only sometimes with `@if`
- set things on elements with square brackets, such as `[checked]` and `[class.read]`
- make a component that takes data with `input()` and reports with `output()`

### Try it yourself

1. Add a **Remove read books** button that keeps only the books you have not read.
2. Show the books you have not read first.
3. Show "You have read them all!" when every book is ticked off.

### Read more

- [Control flow](https://angular.dev/guide/templates/control-flow) in the Angular guide
- [Inputs](https://angular.dev/guide/components/inputs) and [outputs](https://angular.dev/guide/components/outputs) of components
