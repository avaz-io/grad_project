# Mentoria design system

The look: **premium and cinematic**. A single warm burnt-orange hue in many shades, from deep brown-orange at the edges to a glowing orange centre, with cream text. Large, light headlines mix thin and bold words. The layout is an editorial grid: thin divider lines, small labels in the corners and plenty of empty space.

All values below are CSS variables in `frontend/src/index.css`. In components, always use the variable, never the raw hex code. The reusable components are in `frontend/src/components/ui/` (see [Components](#components)).

The whole site uses the dark ember theme for now. There is no light theme.

---

## 1. Colour: "Ember"

### Palette

| Variable | Hex | Use |
|---|---|---|
| `--ember-950` | `#1A0802` | Darkest edges of the page, modal backdrop, switch track (off) |
| `--ember-900` | `#2E1004` | Page background |
| `--ember-800` | `#4A1A06` | Cards, panels, inputs; text on cream buttons |
| `--ember-700` | `#6B2508` | Hover surfaces, outer part of the glow |
| `--ember-600` | `#8F320B` | Raised or active surfaces, accent badges |
| `--ember-500` | `#B5420F` | Core brand orange, switch track (on) |
| `--ember-400` | `#D9581A` | Glowing centre of gradients. **Decoration only: never behind text** |
| `--ember-300` | `#F07A3A` | Focus rings, small accents, text selection |
| `--ember-200` | `#F7A877` | Peach: the thin words in headlines, links |
| `--ember-100` | `#FCD5BA` | Muted text, corner labels, hints |
| `--cream` | `#FFF4EA` | Main text, primary button fill |

### Roles (use these in components)

| Variable | Value | Meaning |
|---|---|---|
| `--color-bg` | ember-900 | Page background |
| `--color-surface` | ember-800 | Cards, panels, inputs |
| `--color-surface-hover` | ember-700 | Card on hover |
| `--color-text` | cream | Main text |
| `--color-text-muted` | ember-100 | Secondary text |
| `--color-text-accent` | ember-200 | Thin headline words, links |
| `--color-placeholder` | `#D9A07E` | Input placeholders |
| `--color-line` | cream at 18% | Divider lines, card borders |
| `--color-line-strong` | cream at 40% | Outline buttons, hovered borders |
| `--color-focus` | ember-300 | Keyboard focus ring |
| `--color-danger` | `#FFA08C` | Error text and borders |
| `--color-danger-surface` | `#3D0E08` | Error message background |
| `--color-success` | `#A9D9A0` | Success text |

A colour is never the only signal: errors always come with a message, and "live" comes with a word next to the dot.

### Readability rules (measured, WCAG AA)

Body text needs a 4.5:1 contrast ratio; large headings (24px+) need 3:1.

| Text | On | Contrast | Allowed for |
|---|---|---|---|
| cream | ember-900 / 800 / 700 / 600 / 500 | 16.3 / 13.4 / 10.2 / 7.4 / 5.2 | All text |
| ember-100 | ember-900 / 800 / 700 | 12.9 / 10.7 / 8.1 | All text |
| ember-200 | ember-900 / 800 / 700 / 600 | 9.1 / 7.5 / 5.7 / 4.1 | All text on 700 and darker; large text only on 600 |
| ember-800 | cream / ember-100 | 13.4 / 10.7 | Primary buttons, solid badges |
| danger `#FFA08C` | ember-800 / danger-surface | 7.4 / 8.4 | Error text |
| cream | **ember-400** | 3.6 | **Not allowed**: ember-400 is only the glow |

This is why the primary button is **cream with dark brown text**, not orange with white text.

### The glow

The page background is ember-900 with a fixed layer on top (`body::before` in `index.css`): a burnt-orange light at the top centre fading into ember-950 at the edges. It is fixed, so it does not repaint while scrolling.

---

## 2. Typography

Both fonts are loaded with a Google Fonts `<link>` in `frontend/index.html`; there are no npm font packages. Both include the Uzbek letters **oʻ, gʻ** and the ʼ apostrophe.

| Role | Font | Weights | Variable |
|---|---|---|---|
| Headlines | **Host Grotesk** | 300 (thin), 600 (bold) | `--font-display` |
| Body, UI, forms | **Instrument Sans** | 400, 500, 600 | `--font-body` |

### Mixing thin and bold words

Headings are thin (300) and peach by default. Wrap the words to stress in `<b>`: they become bold (600) and cream.

```tsx
<Section first titleAs="h1" title={<>Courses at <b>your level</b></>} />
```

Stress the words that carry the meaning: one or two groups per headline, not every other word.

### Type scale

Sizes marked "fluid" grow smoothly between the two values as the screen widens (CSS `clamp`).

| Variable | Size | Line height | Letter spacing | Use |
|---|---|---|---|---|
| `--text-display` | 52 → 96px (fluid) | 1.0 | -0.03em | One hero headline per page |
| `--text-h1` | 40 → 72px (fluid) | 1.05–1.15 | -0.02em | Page titles (list pages, detail panels, login, 404) |
| `--text-h2` | 32 → 48px (fluid) | 1.15 | -0.02em | Section titles |
| `--text-h3` | 22 → 28px (fluid) | 1.15 | -0.02em | Card titles, modal titles |
| `--text-lg` | 18px | 1.6 | 0 | Intros under titles |
| `--text-base` | 16px | 1.6 | 0 | Body text |
| `--text-sm` | 14px | 1.6 | 0 | Labels, hints, meta |
| `--text-label` | 12px, UPPERCASE | 1.4 | +0.08em | Corner labels, badges |

Rules:
- Paragraphs stay at most about 70 characters wide (`max-width: 38rem` for intros).
- Letter spacing is never tighter than -0.04em.
- Headings use `text-wrap: balance`, so lines break evenly.
- Prices, times and counts use the `.tabular` class, so the digits line up.

---

## 3. Spacing

4px base. Use the variables, never random pixel values.

| Variable | Value | Typical use |
|---|---|---|
| `--space-1` | 4px | Inside badges |
| `--space-2` | 8px | Icon to text, label to field |
| `--space-3` | 12px | Between buttons |
| `--space-4` | 16px | Inside small controls, between form fields |
| `--space-5` | 24px | Card padding, grid gaps |
| `--space-6` | 32px | Between groups |
| `--space-7` | 48px | Title to content |
| `--space-8` | 64px | Corner labels to title |
| `--space-9` | 96px | Large breaks |
| `--space-10` | 128px | Hero breathing room |
| `--space-section` | 64 → 128px (fluid) | Top and bottom padding of every Section |
| `--page-gutter` | 20 → 48px (fluid) | Left and right page margin |
| `--max-width` | 1240px | Content width |

Keep related things close and unrelated things far apart. Leave more space above a heading than below it. Empty space is part of the look: don't fill it.

---

## 4. Radius

Nearly square corners, for an editorial feel.

| Variable | Value | Use |
|---|---|---|
| `--radius-sm` | 2px | Buttons, inputs, badges |
| `--radius-md` | 4px | Cards, modal |
| `--radius-pill` | 999px | Switch track and thumb only |

---

## 5. Shadows

Shadows are dark brown, always with a vertical offset and a soft blur (never a flat coloured halo). Use either a border or a shadow at rest, not both: cards have a thin line at rest and gain a shadow only when lifted on hover.

| Variable | Value | Use |
|---|---|---|
| `--shadow-sm` | `0 1px 2px rgba(26,8,2,.45)` | Primary button, switch thumb |
| `--shadow-md` | `0 10px 24px -8px rgba(26,8,2,.6)` | Primary button hover, pressed card |
| `--shadow-lg` | `0 28px 64px -20px rgba(26,8,2,.8)` | Card hover, modal |

---

## 6. Motion

The site should feel **alive**: content arrives as you scroll, pages slide into each other, and everything clickable answers your pointer. Movement is always quick, smooth and purposeful.

Two hard limits keep it smooth on a weak laptop: **only `transform` and `opacity` are animated**, and **every animation lasts 200–600 ms**. The 100 ms press-down is the one exception: it is instant feedback, not an animation. Endless ambient loops in the hero (electrons, floating atom) are slow by design and live only there.

### Duration tokens

| Variable | Value | Use |
|---|---|---|
| `--duration-instant` | 100ms | Press down (feels immediate) |
| `--duration-fast` | 200ms | Hover colour changes, focus, page fade-out |
| `--duration-base` | 280ms | Switch thumb, release spring, small state changes |
| `--duration-slow` | 480ms | Card lift, outline fill sweep, modal open |
| `--duration-reveal` | 600ms | Scroll reveal, hero entrance, section titles (the longest allowed) |

### Easing tokens

| Variable | Curve | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` (expo out) | Everything that **enters**: reveals, modal, card lift. Fast start, long soft landing |
| `--ease-hover` | `cubic-bezier(0.25, 1, 0.5, 1)` (quart out) | Hover colour and border changes |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Things that move and stay, and **exits** (modal close) |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | A small overshoot: button release, switch thumb, select chevron. **Only on small controls**, never on cards, sections or page content |

### Other motion tokens

| Variable | Value | Meaning |
|---|---|---|
| `--stagger` | 70ms | Delay between items in a group |
| `--stagger-max` | 6 | From the 7th item on, no extra delay |
| `--reveal-distance` | 28px | Slide-up distance |
| `--reveal-distance-x` | 56px (32px on phones) | Slide-in-from-the-side distance |
| `--pop-scale` | 0.94 | Where `<Reveal from="pop">` starts |
| `--press-scale` | 0.97 | Button size while pressed |
| `--lift-sm` | -2px | Button hover lift |
| `--lift-md` | -4px | Card hover lift |

### Rules

1. **Scroll reveal.** Content below the first screen fades in and slides into place when it enters the screen, once. Use `<Reveal>`. Lists stagger: item *n* waits `n × 70ms`, capped at 6 items, so long lists never feel slow. Section titles further down the page slide in the same way (built into `Section`).
2. **Direction has meaning.** Single blocks slide **up** (`from="up"`). Cards and rows use `from="side"`: sections take turns, so the content of odd sections comes in from the left and of even sections from the right (`--reveal-side`, set in `index.css`), and the stagger makes each row sweep in. Numbers and quotes **pop** (`from="pop"`: grow from 0.94). Don't mix directions inside one card.
3. **Don't animate the same way everywhere.** Each page gets one memorable entrance (usually the hero). Other sections reveal more quietly. Not every element needs a reveal: headings in view on page load should just be there.
4. **Hover = invitation, press = answer.** Every clickable thing has both:
   - Buttons: lift 2px on hover; shrink to 0.97 in 100ms on press; spring back on release. Outline buttons fill with cream from the left; ghost buttons grow an underline from the left.
   - Cards: lift 4px, gain a shadow, the border warms up and an ember glow follows the pointer. On press they sink back (scale 0.985). The shadow and the glow are layers that fade in (`::after`, `::before`), so only opacity and transform change.
   - Links with text: an underline grows from the left (the global `.grow-line` class: a 1px bar that scales).
   - Switches: the thumb springs across; while pressed it stretches wider.
   - The EN/UZ switch and `FilterTabs`: the cream marker or line slides to the new item using `--ease-out`.
   - Time chips: lift 2px on hover, shrink on press; the picked chip turns cream and **pops** (0.92 → 1.05 → 1, on the separate `scale` property so it adds to the hover lift).
   - Carousel: Previous/Next buttons, arrow keys (move focus to the neighbouring card), swipe, and mouse drag. Let go and the row glides to the nearest card, further after a quick flick.
5. **Only cheap properties.** Animate `transform` and `opacity`. Colour changes on small controls (a link, a button border) are fine; anything bigger fades a layer in instead. Never animate `width`, `height`, `top`, `margin`, `padding`, `clip-path`, `filter` or `background-size`: the browser has to redraw or re-measure the page and it stutters. The one exception is the switch thumb's small width stretch.
6. **Exits are faster than entrances** (modal: opens in 480ms, closes in 280ms).
7. **Reduced motion.** If the system setting "reduce motion" is on, every transition and animation finishes instantly: content simply appears and nothing slides. CSS handles this once in `index.css` (plus fallbacks in `Reveal`, `Section` and the carousel); the JavaScript motion checks the setting itself: no page transitions, no parallax, and the numbers show their final value at once. Never remove it.
8. **Nothing waits for an animation.** Clicks work immediately; an animation never blocks input or hides content that is needed.
9. **Page transitions.** Clicking a link to another page runs through the View Transitions API (`usePageTransitions.ts`): the old page fades out in 200ms and the new one fades in and slides in 420ms, from the right when you go deeper (list → detail), from the left when you go back up, up otherwise. The navbar has its own `view-transition-name` and stays still. Browsers without the API, and the Back/Forward buttons, get a simple fade-in from `Layout`.
10. **The hero entrance.** The headline's words rise in one by one (70ms apart), then the intro and buttons; the atom fades and grows in. While you scroll, the atom moves up a little faster than the page (parallax, wide screens only, so it never slides over text on a phone).
11. **Counting numbers.** The stats count up from 0 in 600ms (quart-out) when they scroll into view. Screen readers get the real number at once.
12. **Ambient motion only in the hero.** Endless loops (the floating atom, its electrons and the drifting subject icons) live only in the home hero's visual. They are slow, use only `transform` and `opacity`, never sit behind text, and stop completely, keeping a still picture, when "reduce motion" is on.

---

## 7. Components

All live in `frontend/src/components/ui/` and can be imported together:

```tsx
import { Badge, Button, Card, Input, Modal, Reveal, Section, Select, Switch } from "../components/ui";
```

| Component | What it is | Key props |
|---|---|---|
| `Button` | Action button with hover, press and loading states | `variant`: `primary` / `outline` / `ghost`; `size`: `sm` / `md` / `lg`; `loading`; `fullWidth` |
| `buttonClassName()` | Gives a router `<Link>` the same look as a button | `{ variant, size, fullWidth }` |
| `Input` | Text field with label, hint and error, wired for screen readers | `label`, `hint`, `error`, plus normal `<input>` props |
| `Select` | Native dropdown in the same style, with a chevron that flips on focus | `label`, `options`, `placeholder`, `hint`, `error` |
| `Card` | Surface for one item. With `to` it becomes a link with lift, press and pointer glow | `to`, `children` |
| `Badge` | Short uppercase label | `variant`: `outline` / `solid` / `accent`; `live` (pulsing dot) |
| `Modal` | Dialog on the native `<dialog>`: traps focus, closes on Escape, backdrop click or ✕, animates in and out | `open`, `onClose`, `title`, `footer` |
| `Section` | Full-width page band: thin divider line that draws itself in, corner labels, title and intro. `titleAs="h1"` gives the page-title size; `first` (the first section under the navbar) has less space on top | `title`, `titleAs`, `intro`, `cornerLeft`, `cornerRight`, `divider`, `first` |
| `Switch` | On/off toggle (`role="switch"`) with spring thumb | `checked`, `onChange`, `label`, `disabled` |
| `FilterTabs` | A row of filter buttons on a thin line; a cream line slides under the chosen one (transform only, measured with a ResizeObserver) | `label`, `options`, `value`, `onChange` |
| `Reveal` | Wrapper that slides/fades its content in when it scrolls into view | `from`: `up` / `side` / `pop` / `left` / `right` / `fade`; `index` (for stagger) |
| `useInView` | Hook behind Reveal and Section: becomes `true` once the element is on screen | `threshold` |

### Example: a staggered course grid

```tsx
<Section cornerLeft="Courses" cornerRight={`${courses.length} results`} title={<>Courses <b>for you</b></>}>
  <div className={styles.grid}>
    {courses.map((course, i) => (
      <Reveal key={course.id} index={i} from={i % 3 === 0 ? "left" : i % 3 === 2 ? "right" : "up"}>
        <Card to={`/courses/${course.id}`}>
          <Badge variant="accent">{course.level}</Badge>
          <h3>{course.title}</h3>
          <p className="tabular">{formatPrice(course.price)}</p>
        </Card>
      </Reveal>
    ))}
  </div>
</Section>
```

---

### Page patterns (in `frontend/src/components/`)

| Pattern | Where | What it is |
|---|---|---|
| Navbar | `Navbar.tsx` | 64px bar with one bottom line. The active link gets a cream line sitting on that bottom line; hover grows a faint one. EN/UZ switch with a sliding cream marker. Below 1000px the links become a full-screen menu that wipes down and staggers the links in (Escape closes it) |
| List page | `pages/Courses.tsx` etc. | One `<Section first titleAs="h1">`: corner labels (part of the site / result count), light/bold title, intro, filters between two lines, then a 3-column grid of cards wrapped in `<Reveal index={i % 3} from="side">` |
| List cards | `CourseCard`, `PersonCard`, `LectureCard` | Built on `Card`, sharing `ListCard.module.css`: top row (badges or avatar), title, details, footer line with price and language |
| Detail page | `detail/DetailPage`, `DetailHeader`, `DetailSection` | Back link and kind label in a top row; an ember-gradient header panel whose glow lights up once on load, with a facts strip that slides in; then sections with a top line, title on the left and content on the right |
| Lesson outline | `detail/LessonList` | Numbered list (01, 02...) with type, length and "Free preview" |
| Time slots | `detail/SlotPicker` | Free times grouped by day as chips; picking one shows it above the Book button |
| Auth pages | `AuthLayout` | Headline on the left (stays in view while the form scrolls), form in a dark ember panel on the right |

Uzbek dates are built from our own month and weekday names in `utils/format.ts`, because browsers do not all ship Uzbek date names.

## 8. Accessibility checklist

- Contrast follows the table in section 1.
- Every interactive element shows a 2px ember-300 focus ring when reached with the keyboard (`:focus-visible`).
- Form fields always have a visible label; errors are announced (`role="alert"`) and linked with `aria-describedby`.
- Text selection, the text cursor and scrollbars use the palette (set in `index.css`).
- Reduced motion is respected (section 6, rule 7).

## 9. Migration note

Done: every page now uses the ember components and role variables, and the old variable names (`--color-primary`, `--color-white`, `--color-border`, …) have been removed from `index.css`. Do not bring them back; use the role variables in section 1.
