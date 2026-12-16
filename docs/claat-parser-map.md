# claat Markdown parser: how it actually works

Source: `googlecodelabs/tools`, cloned into `reference/googlecodelabs-tools` (archived; last commit `873fe39`, 2024-02-20, "add vimeo (#825)").
Licence: Apache 2.0. Anything ported from it needs a NOTICE file.

This document records what the code does, not what its README says. Where the two differ, the difference is listed under **Quirks**.

## 1. Pipeline

```
.md file
  │ 1. convertImports()        <<file.md>> lines → <!--__unsupported_import_zmcgv2epyv=file.md-->
  │ 2. goldmark v1.3.7         CommonMark + Typographer + Table extensions, raw HTML allowed (WithUnsafe)
  ▼
HTML string
  │ 3. golang.org/x/net/html   parse into a DOM tree
  ▼
DOM
  │ 4. parseMarkup()           walk <body> children: title, metadata, steps, content nodes
  │ 5. finalizeStep()          BlockNodes() + CompactNodes() merge adjacent inline nodes into paragraphs
  ▼
types.Codelab { Meta, Steps[] { Title, Tags, Duration, Content: node tree } }
  │ 6. render/html.go          node tree → HTML fragments
  │ 7. render/template.html    wraps steps in <google-codelab> / <google-codelab-step>
  ▼
index.html + codelab.json
```

Key files:

| File | Role |
|---|---|
| `claat/parser/md/parse.go` | Entry point, metadata, steps, node builders |
| `claat/parser/md/html.go` | DOM predicates (`isInfobox`, `isMeta`, …) and helpers |
| `claat/parser/trim.go` | Merges adjacent text, code, link and list nodes |
| `claat/nodes/*.go` | The 18 node types |
| `claat/types/codelab.go` | `Meta`, `Codelab` and `Step` structs (the `codelab.json` shape) |
| `claat/render/html.go` | Node → HTML (the viewer's input contract) |
| `claat/render/template.html` | Page shell that loads codelab-elements from a CDN prefix |

**Design note for ngx-codelabs:** claat converts to HTML first and then pattern-matches the DOM. A TypeScript port can make the same choice (markdown-it or marked, then parse5 or a DOM), or work directly on the Markdown syntax tree. The DOM-first approach is what makes the HTML forms (`<aside>`, `<button>`, `<form>`) work, so a pure Markdown-AST port must still handle raw HTML blocks.

## 2. Document structure

Top-level walk in `parseMarkup` (`parse.go:245`). Each direct child of `<body>`:

| Condition | Action |
|---|---|
| `<h1>` and no title yet | Sets `Title` (text, trimmed) |
| `<p>` and no `id` yet | Parsed as the **metadata block** (§3) |
| `<h2>` | Starts a new step; the H2 text is the step title. An empty H2 is ignored. |
| anything else, before the first H2 | **Silently dropped** |
| anything else, after an H2 | Content of the current step (§5) |

Total duration = sum of step durations (§4), in whole minutes.

## 3. Metadata

- The block is the **first `<p>`** while `id` is still empty. It is split by line and matched against `(.+?):(.+)`.
- Keys are lowercased, then snake_cased: `Feedback Link` becomes `feedback_link`.
- **`id` is required.** Without it, parsing fails with `invalid metadata format, missing at least id`.

| Key (after snake_case) | Field / JSON key | Handling |
|---|---|---|
| `id` | `id` (also copied to `url`) | as-is |
| `authors` | `authors` | as-is. **Singular `author` is ignored.** |
| `summary` | `summary` | as-is |
| `categories` | `category` | comma split, normalised |
| `environments` | `tags` | comma split, normalised |
| `tags` | `tags` | appended to environments |
| `status` | `status` | comma split → string array (`["published"]`) |
| `feedback_link` | `feedback` | as-is |
| `analytics_account` | `ga` | as-is |
| `analytics_ga4_account` | `ga4` | as-is |
| `source` | `source` | as-is |
| `duration` | `duration` | parsed, then **overwritten** by the sum of step durations |
| anything else | `extra[key]` | only if listed in `--pass_metadata`, otherwise dropped |

The YAML-looking front matter used in tests (`parse_test.go:30`) works by accident:

```
---
id: codelab
summary: summary

---
```

The first `---` becomes `<hr>` (top-level, so it is dropped) and the key/value lines become the `<p>`. The **blank line before the closing `---` is required**. Without it, Markdown reads `summary: summary\n---` as a setext **H2**, which creates a step titled after the metadata.

## 4. Step-level directives

A text node whose lowercased content starts with `duration:` or `environment:` (`html.go:44`). Consecutive matching siblings are concatenated.

**`Duration: X`** (`parse.go:484`)
- `N` means minutes, `M:S` means minutes:seconds, and `H:M:S` means hours:minutes:seconds. Components may overflow (`00:90` is 90 seconds).
- Non-numeric parts are skipped. An empty value gives 0.
- Rounded **up** to the whole minute (`roundDuration`): `13:37` gives 14 minutes.
- It can appear anywhere in the step, not only on the line after the H2.

**`Environment: web, kiosk`**
- Lowercased tags are added to the step's and the codelab's `tags`.
- Every node after the directive is tagged with that environment until the next header resets it. If the previous node was a header, the header is tagged too.
- When rendering for an environment, steps and nodes that don't match it are skipped.

## 5. Content constructs

Dispatch order is `parseNode` (`parse.go:333`); the first match wins.

| # | Markdown / HTML input | Detected by | Node | Rendered HTML (`render/html.go`) |
|---|---|---|---|---|
| 1 | `Duration:` / `Environment:` | `isMeta` | (directive, §4) | none |
| 2 | Plain text, `<br>`, `**b**`, `*i*`, `` `code` `` | text node | `Text{Bold,Italic,Code}` | `<strong><em><code>`. `\n` becomes `<br>`. |
| 3 | `[label](url)` | `<a>` | `URL{href,name,target}` | `<a href name target>` |
| 4 | `![alt](src "title")` | `<img>` | `Image{alt,title,width}` | `<img alt title style="width:Npx" src>` |
| 4a | `![https://www.youtube.com/watch?v=ID](x)` | img alt contains `youtube.com/watch` | `YouTube` | see #12. The ID comes from an `id` attribute, which Markdown images don't have. **Likely broken.** |
| 4b | `![https://<allowed-host>/…](x)` | img alt is an https URL on the allowlist | `Iframe` | `<iframe class="embedded-iframe" src>` |
| 5 | `<button>[Download X](url)</button>` | `<button>` containing `<a>` | `URL` wrapping `Button{download}` | `<a href><paper-button class="colored" raised><iron-icon icon="file-download">…`. The download icon appears only if the link text starts with "download ". |
| 6 | `### … ######` | H3–H6 | `Header{level 2–5}` | `<h2 is-upgraded>…<h5>`. **Levels shift down by one.** |
| 6a | `### What you'll learn` / `What we've covered` | header text, case-insensitive | `HeaderCheck` | `<h2 class="checklist">`. The **next list** becomes `<ul class="checklist">`. |
| 6b | `### Frequently Asked Questions` | header text | `HeaderFAQ` | `<h2 class="faq">`. The next list becomes `<ul class="faq">`. |
| 7 | `- item` / `1. item` | `<ul>`/`<ol>` | `ItemsList{type,start}` | `<ul>` or `<ol type start>`. Adjacent lists of the same type are merged. |
| 8 | ```` ```console ```` | `<code class="language-console">` | `Code{term:true}` | `<pre>…</pre>` (no `<code>`, no highlighting) |
| 9 | ```` ```lang ```` | `<code>` inside `<pre>` | `Code{lang}` | `<pre><code language="language-lang" class="language-lang">` |
| 10 | `<aside class="positive|negative">…</aside>` | `<aside>` | `Infobox` | `<aside class="special">` (positive) or `class="warning"` (negative). Any class other than `negative` counts as positive. |
| 11 | `> aside positive` / `> aside negative` + following lines | `<blockquote>` whose first paragraph starts with that text | `Infobox` | as #10. **This is the working Markdown-native syntax.** |
| 11a | `Positive` then `: text` on the next line | `<dt>` with text "positive" | `Infobox` | **Never fires.** See Quirks. |
| 12 | `<video id="ID"></video>` | `<video>` | `YouTube{id}` | `<iframe class="youtube-video" src="https://www.youtube.com/embed/ID?rel=0" …>` |
| 13 | `<form><name>Q</name><input value="A">…</form>` | `<form>` with `<name>` + `<input>` | `Survey{id: "<codelab-id>-N"}` | `<google-codelab-survey survey-id>` with `<h4>` + `<paper-radio-group>` |
| 14 | GFM table | `<table>` with ≥1 `tr`/`td` | `Grid` (colspan/rowspan; empty trailing cells widen colspan) | `<table><tr><td colspan rowspan>` |
| 15 | `<<file.md>>` alone on a line, outside code | import comment | `Import{url}` | contents spliced in at export time. Fragments cannot import or contain H1/H2. |
| — | Anything else (`<div>`, `<span>`, `<p>`, `<em>` …) | none | children parsed recursively; the wrapper is **discarded** | none |

Iframe allowlist (`nodes/iframe.go:5`): carto.com, codepen.io, dartlang.org, dartpad.dev, demo.arcade.software, github.com, glitch.com, google.com, google.dev, observablehq.com, repl.it, stackblitz.com, and more (see the file). Hostnames must match exactly, so `www.` subdomains fail.

Post-processing (`parser/trim.go`): inline nodes that share a block parent (`p`, `li`, `div`, `h*`) are wrapped in a block `List` and rendered as `<p>`. If a paragraph holds only images it becomes `<p class="image-container">`. Adjacent text with the same style, adjacent code with the same language, and adjacent links to the same URL are merged.

## 6. Output contracts

**`codelab.json`** (from `types.Meta`, plus export fields):

```json
{
  "environment": "web", "format": "html", "prefix": "https://storage.googleapis.com",
  "updated": "…", "id": "…", "duration": 14, "title": "…", "summary": "…",
  "source": "codelab.md", "theme": "", "status": ["published"],
  "category": ["…"], "tags": ["web"], "feedback": "…", "url": "…",
  "authors": "…", "ga": "…", "ga4": "…", "extra": {}
}
```

Note: the JSON key is `category`, not `categories`. Status is an array. Step content is **not** in the JSON; it exists only in `index.html`.

**`index.html`** (`render/template.html`):

```html
<google-codelab id title environment feedback-link codelab-gaid codelab-ga4id>
  <google-codelab-step label="Step title" duration="5">…rendered nodes…</google-codelab-step>
</google-codelab>
<!-- scripts and CSS loaded from {{prefix}}/claat-public/… : the Google storage bucket -->
```

Custom elements the viewer must replace (in `codelab-elements/`): `google-codelab`, `google-codelab-step`, `google-codelab-survey`, `google-codelab-about`, `google-codelab-index`, `google-codelab-analytics`. The output still emits Polymer-era tags (`paper-button`, `iron-icon`, `paper-radio-group`).

## 7. Quirks and compatibility traps

1. **The documented `Positive` / `: text` infobox syntax does not work in the current code.** The parser looks for `<dt>`, but goldmark is configured without the DefinitionList extension (`parse.go:236`), so this syntax never produces a `<dt>`. The text comes out as a paragraph. The repo's own `sample/codelab.md` still uses it. Its shipped 2019 output (made before the switch to goldmark) is inconsistent: one box rendered and one leaked as `: This will appear…`. This matches the 2020 mailing-list complaint. **Decision for ngx-codelabs:** support it, since authors expect it.
2. **`author` (singular) is ignored**, but common tutorials and the repo's sample use it. Accept both.
3. **Metadata `duration` is always overwritten** by the sum of step durations.
4. **Heading levels shift down** (`###` renders as `<h2>`).
5. **Content between the title and the first `##` is dropped.**
6. **Typographer + textCleaner:** smart quotes are converted to curly and then partly back (`’ “ ” …` become ASCII), while `‘`, en dash and em dash (`--`, `---`) survive. Code blocks are unaffected.
7. **Unknown HTML wrappers are unwrapped.** For example `<div class="x">` loses its element and attributes. Raw HTML is not passed through verbatim.
8. **`{{` is escaped to entities** (`ReplaceDoubleCurlyBracketsWithEntity`) because of Polymer binding. An Angular viewer needs the same protection: Angular will not interpolate `{{` inside `[innerHTML]`, but it would in compiled templates.
9. **The YouTube-via-image path** (`![https://youtube.com/watch?v=…]`) looks for an `id` attribute that Markdown images never have, so it probably returns nil. Verify this against a built claat.
10. **Infobox class names are `special` and `warning`**, not `positive` and `negative`.

11. **The documented multi-line `<button>` form does not work.** With `<button>` on its own line, CommonMark leaves `[Download](url)` as plain text. `<button>[Download](url)</button>` on one line works.
12. **Markdown inside `<aside>` needs blank lines around it**, for the same reason.
13. **Empty table cells widen the cell before them** but are still emitted, so the row ends up with too many columns.

## 8. Where `@ngx-codelabs/core` differs on purpose

Everything else is meant to match claat. These differences only affect input that claat drops, garbles or rejects:

| Input | claat | `@ngx-codelabs/core` |
|---|---|---|
| `Positive` / `: text` | plain paragraph | infobox |
| `<button>` on its own line around a Markdown link | plain text | button |
| `author:` | ignored | same as `authors:` |
| Metadata containing inline markup | everything after the markup is lost | kept, as plain text |
| Front matter without a blank line before the closing `---` | becomes a bogus step | read as metadata |
| `<<file.md>>` inside a code fence | internal placeholder comment is shown | shown as written |
| `![https://youtube.com/watch?v=ID](x)` | dropped | YouTube embed |
| Image whose alt text merely contains `https://` | can be dropped | image |
| Image with a non-numeric `width` | dropped | image without a width |
| Title with inline markup | contains a line break | one line |
| List item with several paragraphs | paragraphs run together | separate paragraphs |
| Empty table cell | see quirk 13 | one normal cell |
| Embeds from `angular.dev` | not on the allowlist, so shown as an image | iframe |
| `title="app.ts"` and `{2,4-6}` after a code fence's language | ignored | file name and emphasised lines |
| `<th>` cells | same as `<td>` | `header: true` |
| `‘` (left single quote) | left curly, while `’` is made straight | both made straight |
| Checklist header at the end of a step | also styles the first list of the next step | does not carry over |

The viewer also shows an image's title as a caption (claat: on mouse hover only), and labels callouts "Tip" or "Warning" unless the author starts them with a bold label such as `**Note:**`.

Not reproduced: raw `<dl><dt>positive</dt>…` HTML as an infobox.

**Verification status:** claat's document-level tests are ported (`parse-codelab.spec.ts`). Its tests of internal HTML helpers (`html_test.go`) are not, because the helpers differ. The content expectations come from reading claat's source; output has not been compared with a running claat.

## 9. Building a test suite against claat

- `parse_test.go` and `trim_test.go` are ported to `parse-codelab.spec.ts`.
- `sample/codelab-4-codelab-markdown/` is 2019 output and does **not** match the current parser, so don't use it as a reference output.
- The best reference output comes from building claat at `873fe39` (Go is **not installed** on this machine) and running it over a set of real codelabs: the sample, plus public `.md` codelabs from GDG and community repos. The `index.html` and `codelab.json` it produces become the expected outputs to compare against.
