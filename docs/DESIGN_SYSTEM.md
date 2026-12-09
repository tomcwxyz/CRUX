# CRUX design system

The pilot's styling lives in `apps/pilot/app/globals.css` (tokens, base elements, shared components) plus CSS modules beside components. Component styles that used to be injected through `<style>` tags now live in `apps/pilot/app/styles/`.

## Identity

- **The four reasoning states are the signature.** Each owns one colour and one mark, used the same way everywhere: SAYS `--says` (indigo), SHOWS `--shows` (green), HAPPENED `--happened` (ochre), UNKNOWN `--unknown` (slate, drawn dashed). The logo mark is a 2×2 key of the four. Don't reuse these colours for anything else.
- **AI is highlighted, not alarmed.** AI steps in a process use the highlighter wash (`--ai-soft` with `--ai-edge`, `--ai` for small chips). People and decisions have a solid ink border, actions a dashed one.
- **Red means attention only.** `--attention` is for "may materially affect people", contradictions, errors and warnings. It is not a decorative accent.
- **Everything else is quiet:** cool paper (`--paper`), deep ink (`--ink`), hairlines (`--line`, `--line-strong`).

## Type

- `--font-display`: Newsreader (optical sizes). For headings and short reading moments: step names, claims, facts.
- `--font-sans`: Atkinson Hyperlegible Next. For all interface and body text.
- The scale runs from `--text-xs` (12px, the minimum) to `--text-display`. Weights are `--weight-regular`, `--weight-strong` (650) and 700.
- Labels are in sentence case at `--text-sm` with `--weight-strong`, in `--muted`. Don't use tracked-out uppercase labels. The literal state names SAYS, SHOWS, HAPPENED and UNKNOWN are the only exception.

## Controls

- `.btn` is a secondary action, `.btn.primary` the single main action and `.btn.ghost` a quiet action.
- A chosen option is a selection, not an action. Use `aria-pressed="true"` (or `.selected`) and it gets the outlined state. Never mark a selection with `.primary`.
- Controls use `--r-md`, cards `--r-lg` and large surfaces `--r-xl`. `--r-pill` is only for tags and flags.
- Focus: every interactive element shows `--focus` on `:focus-visible`.

## Spacing and layout

- Spacing uses `--s1` to `--s8` (a 4px base), `--container`, `--container-narrow` and `--measure` for line length.
- Fields placed directly in `.grid` take half the width by default. Use `.span-4`, `.span-6` or `.span-12` to change that. They stack on narrow screens.

## Rules for new styles

1. Use tokens, not literal colours, fonts, radii or rgba tints (`--tint-*`, `--edge-*`).
2. Prefer a CSS module beside the component. Avoid inline `style={{}}` except for truly dynamic values.
3. Check the page at 390px and 1440px.
4. Motion is reduced automatically under `prefers-reduced-motion`.

## One record view

Every view of a record is built from the same source: the working record in the app, the downloaded HTML, the hosted page (`/r/…`), the hosted and pasted website embed, and the inspector (`/read`).

- **Structure:** `apps/pilot/lib/record-view/record.ts` describes the record as a small, framework-free tree (`tree.ts`). It is rendered to React in the app (`components/record-view.tsx`) and to escaped HTML for exports. Editing controls are added only through named slots (`tools`, `declarations`, `evidence`, `unknowns`, `after`). Slots are never rendered in exports.
- **Styles:** `lib/record-view/styles.ts` (`recordCss`). The app injects it once in `app/layout.tsx`, and exports carry it inline. Its rules are scoped to `.crux-record`, `.crux-page`, `.crux-scope` and `.crux-embed-scope`, so an embed can't affect, or be affected by, the host page. A test keeps its colours in step with `globals.css`.
- **Fonts:** downloaded and hosted records include Newsreader and Atkinson Hyperlegible Next as inline data, about 120KB. This keeps them offline and looking like the app. Website embeds don't include the fonts, to keep the pasted snippet small, so they fall back to the host site's serif and sans. To regenerate the fonts, run `node apps/pilot/scripts/build-record-fonts.mjs`.
- **Hosted pages** are rendered from the stored payload each time they're requested, so older publications pick up the current look. If the payload no longer matches its fingerprint, the page falls back to the stored HTML.

To change how a record looks, change `record.ts` or `styles.ts`. Don't style a single view on its own.
