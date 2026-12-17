# Design concept: the next line

The platform looks and behaves like code being written. A learner only ever has to deal with one
thing: the next line. Every screen should make that line obvious.

## Three states

| State | Meaning | Look |
|---|---|---|
| Before | Already there, or already done | Grey text (`text-muted-foreground`) |
| Next | New, or where you are now | Full-strength text on a light band with a solid bar at its start (`next-line`) |
| Running | Happening now | Solid black, white text (reversed in dark mode) |

Use a state only when it is true. A bar on something that is not new or current is decoration.

## Rules

- **Black and white.** Colour only carries meaning: tips, warnings, errors and code.
- **Show it working.** Prefer something the visitor can use over a description or a picture of it.
- **Movement answers an action.** A line arrives because someone pressed Next; the cursor climbs
  because someone scrolled, and goes back down when they scroll up. The only exception is one
  short arrival when a page opens or a section first comes into view. People who ask for reduced motion get the finished picture.
- **Left aligned**, like code. Nothing is centred except inside buttons.
- **Say what is true.** Real times, real counts, real names. No invented learners or logos.

## Parts

- **The cursor:** a text cursor with eyes. It marks where the next line goes, and it hops from step to
  step. In the hero its eyes follow the mouse and it
  jumps when the visitor makes progress. Use it only where it marks the current place, and
  never on things that are repeated or that people compare, such as cards. It becomes a distraction.
- **Steps:** lines that move further in, or stairs that go up. Both echo the logo.
- **Logo:** three lines of code, each indented further, so that they form steps. The last one is
  solid: the next line.
- **Codelab covers:** drawn from the codelab itself. One stair for each step, as wide as the step is long.
  They get darker towards the finish. No stock pictures.
- **Type:** Atkinson Hyperlegible, made to be easy to read. Headings are bold, large and tight.
- **Components:** [Spartan](https://spartan.ng) with its neutral theme. Dropdowns are our `Picker`,
  which is Spartan's Select; never the browser's own.

## Where the idea came from

On 2026-12-16 we compared Next.js, Angular, Svelte, Vite, Astro, Tailwind, React, shadcn/ui, Spartan,
Linear, CodeCrafters, Brilliant, Scrimba, Boot.dev and Exercism. The memorable ones have one idea of
their own that runs through everything, make a short claim, and let you act at once.
