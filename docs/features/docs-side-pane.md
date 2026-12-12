# Feature: documentation side pane

Status: **deferred until after launch** · ngx-codelabs extension (not in claat)

> Decision (2026-12-12): build this only after the core product (parser + viewer + builder) is live and people are using it. Keep the design here; don't let it shape the v1 data model or scope.

## Goal

Codelab authors link to official documentation inside a step. When the learner clicks the link, the docs open in a **pane on the right**, next to the step. The learner reads the reference without losing their place in the codelab.

```
┌──────────┬──────────────────────────────┬─────────────────────────┐
│ Steps    │  Step 3: Add a signal        │  📖 Signals · angular.dev│
│          │                              │  [↗ new tab] [✕]         │
│ 1 ✓      │  Create a counter using      │                         │
│ 2 ✓      │  [signal()](📖)  ← click     │   (docs page)           │
│ 3 ●      │                              │                         │
│ 4        │  ```ts                       │                         │
│          │  count = signal(0);          │                         │
│          │  ```                         │                         │
│          │           [Back] [Next]      │                         │
└──────────┴──────────────────────────────┴─────────────────────────┘
```

## Rule: stay compatible with claat

The same `.md` file must still build with claat. claat should show a normal link (degrade gracefully), never break or leak syntax. All three authoring forms below meet this rule.

## Authoring syntax

### 1. Inline doc link (per link)

Add the link title `"docs"`:

```md
Create a counter using [signal()](https://angular.dev/guide/signals "docs").
```

- **claat:** the parser ignores link titles (`parse.go:885`, `link()` reads only href, name and target), so it renders a normal link.
- **ngx-codelabs:** the link gets a 📖 marker and opens in the pane.

### 2. References section (per step)

This follows claat's existing special-header pattern (`What you'll learn`, `Frequently Asked Questions`):

```md
### Documentation
- [Signals guide](https://angular.dev/guide/signals)
- [spartan Button](https://spartan.ng/components/button)
```

- **claat:** renders a normal heading and list.
- **ngx-codelabs:**
  - Every link in the list opens in the pane.
  - The list also appears as a **"Docs for this step"** menu in the pane header.
  - Recognised headings, case-insensitive: `Documentation`, `References`, `Further reading`.

### 3. Docs domains (whole codelab)

In the metadata block:

```
docs_domains: angular.dev, spartan.ng, primeng.org
```

- Any link to these domains opens in the pane, with no per-link markup.
- **claat:** drops unknown metadata keys, so nothing changes there.

## Embeddability: the key constraint

Many doc sites refuse to be shown inside another page (`X-Frame-Options` or a CSP `frame-ancestors` rule). Results checked on 2026-12-06:

| Site | Embeddable in the pane |
|---|---|
| angular.dev | ✅ |
| spartan.ng | ✅ |
| primeng.org | ✅ |
| typescriptlang.org | ✅ |
| rxjs.dev | ✅ |
| tailwindcss.com | ✅ |
| developer.mozilla.org | ❌ `X-Frame-Options: DENY` |
| firebase.google.com | ❌ `frame-ancestors` |
| docs.github.com | ❌ `SAMEORIGIN` |
| nx.dev | ❌ `DENY` |

A browser **cannot reliably detect** a blocked frame at runtime (`load` still fires), so detection happens **at build time**:

- `@ngx-codelabs/builder` fetches the headers for every doc link. It records `embeddable: true/false` and the page `<title>` and description in the codelab JSON.
- **Embeddable** links open the live page in the pane.
- **Blocked** links show a **preview card** in the pane: the title, the description, the URL, and an "Open in new tab ↗" button.
- **Runtime-only use (no builder):** the viewer uses a built-in list of known-blocked domains, which authors and host apps can extend. Unknown domains are tried in the pane and always show an "Open in new tab" button.

## Viewer behaviour

- **Layout:**
  - **Desktop:** the pane pushes the content and can be resized (default 40% wide). Its width is remembered in `localStorage`.
  - **Under about 1024px:** it becomes an overlay sheet from the right.
  - **Phone:** it becomes a full-screen sheet.
- **Header:** the page title, the domain, "Docs for this step" (form 2), open in new tab, and close.
- **State (signals):** `activeDoc = signal<DocRef | null>(null)`. The open doc stays open when the learner changes step, unless they close it.
- **Deep link:** `?step=3&doc=<encoded-url>` restores the pane.
- **Keyboard:**
  - `Esc` closes the pane.
  - The left/right arrow step shortcuts are ignored while focus is inside the pane.
  - Opening the pane moves focus into it; closing it returns focus to the link.
- **Accessibility:** the pane is a `role="complementary"` region labelled with the doc title. Doc links carry a visually hidden "(opens documentation panel)" label.

## Security

- **HTTPS only.** Other links fall back to a normal link.
- **Sandboxed iframe:** `sandbox="allow-scripts allow-same-origin allow-popups allow-forms"` and `referrerpolicy="strict-origin-when-cross-origin"`.
- **Optional allowlist:** host apps can restrict pane domains with `provideCodelabs({ docsPane: { allow: [...] } })`, similar to claat's iframe allowlist.

## Data model addition

```ts
export interface DocRef {
  url: string;
  label: string;           // link text
  title?: string;          // fetched <title> (builder)
  description?: string;    // fetched meta description (builder)
  embeddable?: boolean;    // builder header check; undefined = unknown
  source: 'inline' | 'section' | 'domain';
}

export interface CodelabStep {
  // ...existing fields
  docs: DocRef[];          // every doc link in the step, in order of appearance
}
```

## UI library skins

Each skin maps the pane to its own component:

| Skin | Pane component |
|---|---|
| spartan | Sheet (`side="right"`) for overlay sizes; resizable panel for desktop |
| Optimus | Drawer (`position="right"`) |
| Default | Plain CSS grid column |

## Open questions

1. Should the pane also support **local docs**, such as a `docs/*.md` file next to the codelab rendered by our own Markdown renderer? That would avoid embedding problems completely.
2. Should doc clicks be counted for analytics? Authors could see which concepts learners look up most, which shows what to explain better in the codelab.
3. Should there be a per-link override, such as `"docs:newtab"`, to force a new tab even for embeddable sites?
