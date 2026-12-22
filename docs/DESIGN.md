# Tagin design guidelines

The rules every screen and component follows. `docs/SPEC.md` says what to build; this file
says how it looks and how components are written. Read it before any UI work. A change to
these rules needs the maintainer's approval and is made here first, then in code.

## 1. Tokens

All values come from the `@theme` block in `client/src/index.css`. Components never use raw
hex values, pixel font sizes or one-off spacing.

### Colour
Use the named colour tokens only (`bg-canvas`, `text-ink`, `border-line`, `bg-tagin` and so
on). Every colour token has a dark-theme value under `:root[data-theme="dark"]`; a new
colour token is added to both. Colour never carries meaning on its own.

### Type scale (decided December 2026: Tailwind's standard scale)
| Role | Class | Size |
|---|---|---|
| Caption (labels under circles, small notes) | `text-xs` | 12px |
| Meta (@name, circle, time, counts) | `text-sm` | 14px |
| Body (captions, posts, list rows, buttons) | `text-base` | 16px |
| Section title | `text-lg` | 18px |
| Screen title | `text-2xl` | 24px |

No other sizes: no `text-xl`, `text-3xl` or larger, and no `text-[13px]`-style values.
Line heights come with each size from the theme.

### Weight
- `font-bold` (700): headers. Screen titles, section titles, card titles, the logo and
  small uppercase section labels.
- `font-medium` (500): buttons, links, form labels and counts.
- `font-normal` (400): everything else, including all sub text.
- No `font-semibold` or `font-extrabold`.

### Fonts
`font-body`, `font-display` and `font-logo` only. All three are the system font until the
three-font system is chosen (SPEC section 7).

### Radii
`rounded-tile` (14px), `rounded-control` (20px), `rounded-card` (24px), `rounded-feed`
(28px) and `rounded-full`. Feed cards that run the full width have no rounding.

### Icons
Remix Icon only (`@remixicon/react`), rounded edges where the icon has sharp corners.
Icon sizes stay as each component already has them; a new icon size needs the
maintainer's approval. Agreed sizes include: bottom bar 20px, action spinner 18px,
Jelly 24px.

### Motion
Use the theme animations (`animate-slide-up`, `animate-page-up`, `animate-jelly-*` and
so on). Every animation is wrapped in `motion-safe:` so reduced-motion users see none.

## 2. Spacing (decided December 2026: 8px steps)
Padding, margin, gap and `space-*` use only these steps:

| Class step | Size | Use |
|---|---|---|
| `1` | 4px | Inside small controls only (chips, badges, icon-to-label gaps) |
| `2` | 8px | Tight groups |
| `4` | 16px | Default screen edge and card padding |
| `6` | 24px | Between sections |
| `8` | 32px | Large separation |
| `10`, `12`, `16` | 40, 48, 64px | Page-level gaps |

- Not allowed: half and odd steps (`0.5`, `1.5`, `2.5`, `3`, `3.5`, `5`, `7`) and
  bracket values like `p-[18px]`.
- Allowed exceptions: `px` hairlines (1px), and safe-area values such as
  `pt-[env(safe-area-inset-top)]` or `pb-[max(2rem,env(safe-area-inset-bottom))]`.
- Element sizes (width and height) may use any 4px step, because touch targets must be at
  least 44px (`h-11`, `w-11`).

## 3. Component conventions

### Where files go
- `client/src/components/`: shared components used by more than one feature.
- `client/src/features/<feature>/`: components, hooks and helpers for one feature.
- `client/src/pages/`: one file per route.

### How a component is written
- One component per file; the file name is the component name in PascalCase.
- Named export (`export function PostCard`). Pages are the only default exports.
- Props are an `interface` named `<Component>Props`; the function returns `JSX.Element`.
- Values used more than once are constants at the top in UPPER_SNAKE_CASE.
- Full Tailwind class names only, never built from strings.
- No comments; the pull request explains the code.

### Every component handles its states
- Loading: skeleton on a screen's first load, Jelly for every other screen load,
  `ActionSpinner` with a busy label on buttons that run an action (SPEC section 7).
- Empty: one short line saying what will appear and, where it helps, what to do.
- Error: the offline screen (`ConnectionError`) for failed loads, a toast for failed
  actions.
- Long content (long names, long captions) and large numbers (12.4k) are checked too.

### Accessibility
- Touch targets at least 44px.
- Every icon-only button has an `aria-label`; decorative icons have `aria-hidden="true"`.
- Toasts use `role="status"`.

### Data and tests
- Data comes only through the RTK Query API in `client/src/app/api.ts`; mock handlers in
  `client/src/mocks/` change with it.
- Each component with behaviour has a test next to it (`PostCard.test.tsx`) using Testing
  Library.

## 4. Before a UI pull request
- [ ] Agreed mockup exists for any new screen or visual change.
- [ ] Only the type sizes, weights and spacing steps above.
- [ ] Checked in light and dark themes.
- [ ] Checked at 360px and 390px wide.
- [ ] Checked with reduced motion on.
- [ ] Loading, empty, error and long-content states seen by hand.
