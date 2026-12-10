# Vishnu Nadh portfolio — Next.js build guide

Dec 10, 2026 · @Vishnunadh

## Purpose and source of truth

Rebuild the Claude Design canvas `Hero-v2.dc.html` as a Next.js site that looks and moves the same at 1440, 820 and 390 px. The canvas is the source of truth for every value below. When this guide and the canvas disagree, the canvas wins; flag the difference instead of choosing.

**Art direction in one line:** minimal, generous white space, one teal water world. Paper backgrounds, a deep-teal and forest palette with coral used sparingly as a full stop, large display type, and motion that feels like water rather than UI.

**Rules that hold everywhere**

- Square corners on every surface. No rounded cards, no shadows.
- Coral (#E08A73) is an accent only: the CTA, small square dots, the logo's full stop, the hero name block on phones.
- Small square dots (6–7 px) are the site's bullet and status motif.
- Text always stays real, selectable DOM text, even where WebGL draws a copy of it.
- Every motion has a reduced-motion path that keeps the final state and drops the movement.
- No new effects. Anything not described here or visible on the canvas is out of scope.

**Delivered with the canvas:** the logo and favicon SVG (`vn-favicon.svg`), four What I do pictures, the Neue Montreal and Roxborough CF font files, and a "Impact section colour fields" sheet that records the cell palette.

## Design tokens

Put every value below in one `tokens.css` as CSS custom properties, and use only these. The canvas still has some colours written inline; the build should route all of them through tokens.

### Colour

| Token | Hex | Used for |
| --- | --- | --- |
| `--paper` | #FEFEFB | Hero, Impact, Experience, Contact backgrounds |
| `--paper-2` | #FBFAF3 | What I do base, light text on dark, cell waiting state |
| `--white` | #FFFFFF | What I do alternate background |
| `--ink` | #111412 | Primary text |
| `--ink-2` | #3A403C | Secondary text, badge text |
| `--teal` | #0F6F74 | About background, teal cell |
| `--deep` | #0A4A50 | Blooms, logo tile, water tint, menu sheet |
| `--forest` | #142E2A | Forest cells, gradient darks |
| `--teal-2` | #2E8A87 | Gradient highlight |
| `--stone` | #E6E3D6 | Stone cell |
| `--pale` | #D5E8E6 | "Currently exploring" label, teal-cell subtitle |
| `--water-3` | #CFE3E0 | Lightest water band tone |
| `--coral` | #E08A73 | CTA, dots, logo full stop |
| `--coral-lt` | #F0A792 | Coral on dark: Menu label, forest-cell subtitle, About bullets |
| `--coral-dk` | #A84E3A | Coral on light: role line, "+" signs |
| `--coral-dk-2` | #974330 | Coral subtitle on stone (4.9:1) |
| `--blush` | #E8C6BC | Text selection |

Contrast already checked on the canvas: off-white on teal 5.7:1, pale green on teal 4.7:1, coral-lt on forest 7.3:1, coral-dk-2 on stone 4.9:1. Do not put `--coral-lt` text on teal (3.0:1).

### Type

Two families, self-hosted with `next/font/local` and `font-display: swap`: **Neue Montreal** (300, 400, 500) for everything, **Roxborough CF** (400) for the first letter of each section heading and the "V" of the name.

| Token | Value |
| --- | --- |
| `--t-display` | clamp(40px, calc(1rem + 6vw - 8px), 104px), line-height .92, tracking -0.045em |
| `--t-head` | clamp(30px, calc(1rem + 2.4vw), 52px), line-height 1, tracking -0.035em |
| `--t-lead` | clamp(20px, calc(1.1rem + .55vw), 26px) |
| `--t-sub` | calc(var(--t-lead) - 4px) |
| `--t-copy` | calc(var(--t-lead) - 8px); 17px tablet, 16px phone |
| `--t-body` | clamp(17px, calc(1rem + .2vw), 19px) |
| `--t-desc` | calc(var(--t-body) - 4px); 16px tablet, 15px phone |
| `--t-small` | 14px |
| Hero name | clamp(84px, min(14.4vw, 28vh), 284px), then fitted by JS (section 4) |
| Section base | 15px / 1.5, weight 500, tracking -0.008em |

About uses looser tracking on dark: heading -0.015em, lead +0.004em, body +0.022em, label +0.03em.

### Space

| Token | Desktop | Tablet (760–1023) | Phone (<760) |
| --- | --- | --- | --- |
| `--pad` (page margin) | clamp(20px, 4vw, 56px) | same | same |
| `--gutter` | clamp(24px, 4vw, 64px) | same | same |
| `--sec-y` (section padding) | clamp(112px, 20vh, 224px) | clamp(104px, 13vh, 152px) | 96px |
| `--sec-gap` (heading to content) | clamp(72px, 12vh, 144px) | clamp(56px, 8vh, 96px) | 56px |
| Header height | 64px | 64px | 64px |

### Motion

| Name | Curve | Used for |
| --- | --- | --- |
| `out` | 1 − (1 − t)^5 | Line and word rises |
| `expo` | 1 − 2^(−10t) | Hero reveals, badges, menu words |
| `soft` | 1 − (1 − t)^3 | Fades, intro wash |
| `inOut` | quartic in-out | Name block sweep |
| `exit` | t^3 | Menu words leaving |
| UI sweep | cubic-bezier(.7, 0, .2, 1) | CTA hover, menu word roll, header slide, underline |
| Water ease | (1 − e^(−7.5t)) / (1 − e^(−7.5)) | What I do colour fill |

## Breakpoints and layout

Three layouts, set by width only: phone under 760 px, tablet 760–1023 px, desktop 1024 px and up. Behaviour that depends on a mouse (hover ripples, the hero name in WebGL, the cursor-driven band) is gated by `(hover: hover) and (pointer: fine)`, never by width.

| Area | Phone (<760) | Tablet (760–1023) | Desktop (≥1024) |
| --- | --- | --- | --- |
| Hero name | Left-aligned; "Nadh" starts under the "i" with the coral name block before it | Right-aligned name group, left half | Right-aligned to the centre line, fitted to the left half, +12 px |
| Hero description | Follows the name, left | Right half, bottom | Right half, bottom |
| What I do | One column, flush: picture then text cell | Two-column z-pattern grid, equal rows | Same as tablet |
| Impact | One column | Two columns | Two columns |
| Experience | Roles stacked; water band fills the section | Roles stacked; band fills | Pinned: left column (heading, company list, progress rules), roles change in place on the right; band 40vw on the left |
| About grid | One column | Two columns | Two columns |
| Menu sheet | Full width | Half width (min 520px) | Half width |
| Header nav links | Hidden (Menu only) | Shown above 720 px | Shown |

Layout rules: the grid in What I do runs full bleed (no side padding). Every other section sits inside `--pad`. Use `100svh` for full-height sections, with a `100vh` fallback.

## Sections

Page order: header (fixed), opening reveal, Hero, What I do, Impact, Experience, About (slides over the held Experience), Contact. The menu sheet sits above everything.

### Header

- Fixed, 64 px, padding `--pad`. Left: logo tile (32 px), "Available" with a pulsing coral square, "Bengaluru, IN hh:mm IST" (live clock, Asia/Kolkata). Right: nav links (Experience, What I do, About) and Menu.
- Hides while the page scrolls (translate -105%, 0.55 s UI sweep) and returns 220 ms after scrolling stops. Always shown within 80 px of the top, while the menu is open, or when it holds keyboard focus.
- Theme follows what sits under its middle (y = 32 px): `hero` = dark left, off-white nav over the bloom, coral Menu, no bar; `light` = all ink on a frosted paper bar (rgba(254,254,251,.9), blur 12 px); `dark` (About, Contact's water band) = all off-white on a frosted deep-teal bar (rgba(10,46,48,.55)).
- Logo: deep-teal tile, off-white "VN" ligature stroke, coral square full stop. On the dark bar the tile inverts (off-white tile, teal stroke). Hover darkens the tile to forest.

### Menu

- Opens a sheet over the right half (full width on phones). It opens and closes with the reveal circle growing from, or shrinking back into, the Menu button: open 1.05 s sine-out, close 0.8 s cosine, rim ripple 26 px.
- The sheet background is the theme gradient shader (section 5). The page behind dims to rgba(17,20,18,.28). The page does not scroll; block wheel and touchmove on the overlay rather than hiding the scrollbar, because hiding it resizes the page.
- Items: What I do, Impact, Experience, About, Contact, each with a 01–05 index. Size clamp(40px, 4.4vw, 72px), weight 400. Hover: the word rolls up and is replaced by the same word in Roxborough CF, coral-lt; the index turns coral-lt; the other items fade to .38.
- Foot: email, LinkedIn, Instagram, the clock. A dialog with `aria-modal`, focus trapped, Esc closes, focus returns to the Menu button.

### Opening reveal

- The page opens on plain paper. The hero (blooms, name, description) and the header appear inside one circle that grows from the centre: 0.35 s hold, 1.9 s sine-out, 90 px feather.
- The circle's rim is pushed by the hero water's height (9 px per unit of surface), and a drop lands at the centre as it starts.
- The hiding mask must apply before any stylesheet or JS loads (the canvas had a coral flash from the button before the mask applied). Use inline styles or critical CSS. There is a 4 s CSS safety fallback, and reduced motion skips the reveal.

### Hero

- Background paper with two teal blooms (top right, bottom left) drawn by the wash shader, the water layer over it, then the text.
- Name: "Vishnu" with "Nadh" at 0.5 em under it, then the role line "Frontend engineer & creative developer" in two lines. On desktop the name group is right-aligned to the centre line, mirroring the description's distance from it. JS fits "Vishnu" to fill the left half from the page margin, then adds 12 px.
- Phone name block: before "Nadh" sits a coral block as tall as its capitals, with an ink square (0.34 of its height) in its bottom-right corner. On entry, ink sweeps across it left to right, then draws back into that corner (1.25 s).
- Entry: letters rise 40% of their size, 0.12 s apart per line. The header slides in and the description and CTA wipe up. After the entry the letters never move again in the DOM.
- CTA "Email me": coral label and a 48 px ink tile with an off-white arrow. On hover a deep-teal block sweeps across once (0.6 s), the label turns off-white and the arrow nudges 2 px.

### What I do

- Heading, then four disciplines: Architecture, Performance, UI/UX, Intelligence. Each has a picture, title (`--t-head`), coral subtitle, description, and tool badges (outlined, `--t-desc`).
- Grid from tablet up: two equal columns, picture and text swapping sides every row, all rows as tall as the tallest text cell, picture covering its cell, full bleed, no gaps. Phones: one column, picture then text cell, no gaps.
- Text cells wait in `--paper-2`. Once a cell is a quarter into view, its colour rises from the foot with a wavy edge (1.25 s water ease), and the ink flips exactly where the edge passes. Fill order: forest, teal, stone, forest. Cells fill one after another, 0.38 s apart.
- Ink per cell: forest = off-white with a coral-lt subtitle; teal = off-white with a pale-green subtitle; stone = ink with a coral-dk-2 subtitle.
- Background shifts between `--paper-2` and white per discipline as the reader scrolls past each one.
- Mouse only: the pictures ripple under the cursor through the WebGL water (section 5). Touch devices get plain images.

### Impact

- Paper background. Three figures (300+ Customer websites, 4+ Years, 150+ Dashboard APIs): large light-weight numerals with a coral-dk "+" and a label, each with a short description. Numbers count up once (1.6 s) when half in view. The final values are in the HTML.

### Experience

- Desktop: the section is pinned (sticky stage, 100svh). Left column: heading, company list (name over years), and a 2 px progress rule under each company that fills while its role is on screen. Right: the current role (title with a wavy warp, coral company/date line, summary, badges). The role changes in place as the page scrolls; its lines rise in, title first.
- Water band: a ribbed-glass, teal-tinted water band on the left 40vw on desktop, filling the whole section on tablet and phone. It responds to the cursor and drifts on its own.
- About slides over the held Experience as a card: the held section moves up 0.2 × viewport, scales to 0.96, and dims to 45% ink. Square edges.

### About

- Theme gradient shader background. Heading, lead line, paragraph, and "Currently exploring" (pale green, with a 1 px underline that draws left to right) above four items with coral-lt 6 px square bullets that pop in one by one. All text off-white, with looser tracking (section 2).

### Contact

- "Say hello" at hero size minus 8 px, a short line, "Or write directly" over the email (fitted to its column), a Copy address button and social links.
- Bottom: a water band with a torn shoreline edge, tilted 2°, filled with the gradient shader. Footer row on it: location and clock, credit line, LinkedIn, Email, Back to top.

## WebGL systems

Port the canvas's shaders as they are: raw WebGL (WebGL2 with a WebGL1 fallback), no three.js. Each effect is one class that owns its canvas and context, starts when it scrolls into view, pauses when it leaves or the tab is hidden, and fully disposes on unmount (textures, framebuffers, programs, `WEBGL_lose_context`). On `webglcontextlost` it falls back to the DOM.

| System | Where | What it draws | Context |
| --- | --- | --- | --- |
| `WashField` | Hero | The two teal blooms, slow fbm drift, fine grain | 1 |
| `WaterField` | Hero (overlay) | Height-field ripples from the cursor, press rings on buttons, the reveal's rippling rim, and the hero name refracted with an RGB split | 1 |
| `WaterField` (band mode) | Experience | Water plus the ribbed-glass band baked from the first What I do picture | 1 |
| `WaterField` (works mode) | What I do, mouse only | The four pictures refracted by cursor ripples, edges straight | 1, fixed and screen-sized |
| `GradientField` | About, Contact band, menu sheet | Domain-warped forest/teal gradient with a coral whisper; the shoreline cut in Contact; the reveal rim in the menu | 1 each, only while visible |

### Water simulation (shared)

- Two half-float RGBA textures, swapped each step; red = height, green = velocity. Step: `avg = (L+R+U+D)/4; v += (avg - h) * 2 * speed; v *= damping * sponge; h += v; h *= 0.999`. Speed 0.3, damping 0.995, gain 10, 60 steps/s with at most 4 per frame, 1 sim cell = 4 CSS px. The sponge damps to ×0.94 within 24 cells of the edges.
- Pointer: a smoothed point (follow 6/s) lays a drop every 12 px of travel (radius 28 px, strength 0.24 × speed/1100, at most 6 per frame). Mouse only. A click drops radius 46, strength 0.8. Buttons marked `data-ripple` send a ring that starts at their outline.
- Settle: 8 s after the last drop, clear the textures and stop stepping. With nothing else moving, stop drawing (the GPU goes idle). Only the Experience band keeps animating.
- Shading: tint `--deep`; light from (0.6, 0.8); shade gain 1.1, capped at 0.3.
- DPR is capped at 1.5. The sim resolution does not depend on DPR.

### Hero name in the water (mouse only)

- After the entry ends (plus 500 ms), rasterise the name's own text spans into a canvas at the water's DPR: each leaf span drawn with its computed font, colour and letter spacing. Use the exact baseline the browser used, found with a zero-size inline-block probe appended to the span. Snap the capture rect to device pixels.
- Upload the canvas as a premultiplied texture. The composite shader samples it at `p + slope × 36 design-px`, with an RGB split of 5 design-px, over paper (#FEFEFB). Design px = canvas width / 1440.
- Swap in the same frame the GL name first draws: set the DOM glyphs to `color: transparent` (not opacity), so the phone name block stays visible. Keyboard focus inside the hero shows the DOM until focus leaves. Recapture after resize, font load and tab return, debounced 250 ms.
- Acceptance: at rest the GL name matched the DOM within about 1.3/255 average difference on the canvas.

### What I do pictures (mouse only)

- One fixed, screen-sized canvas inside the section, `pointer-events: none`, shown only while the section is near view.
- Each frame it reads the four media rects and draws each picture in its cell: cover-fit with the image's `object-position`, sampled at `l + slope × 30 design-px`, clamped inside the cell. It adds teal shade and white light on the slopes, and fades in over 0.6 s once the texture loads. Then the DOM `<img>` goes `opacity: 0`; it stays for links, alt text and the fallback.
- It redraws only when a rect moves, the sim is active, or a fade is running.

## Motion system

One requestAnimationFrame loop runs everything: Lenis smooth scroll (lerp 0.085, wheel ×0.9, touch stays native), a small tween runner, the WebGL fields, the header logic and the cover parallax. Do not add GSAP or Framer Motion. The canvas needs neither, and a second scheduler would fight Lenis.

### Text reveals

- Split elements marked for reveal into word spans; screen readers keep the original text.
- Lines rise from 35% below with `out` over 0.85 s, 0.09 s apart, fading with `soft` over 0.6 s. Section headings reveal letter by letter (35 ms apart, 0.8 s each).
- Titles in What I do and Experience add an SVG turbulence warp (strength = 11% of font size, 6–16 px, settling over 1.4 s).
- Inside a discipline or role, the order is title, then coral line (+0.3 s), description (+0.2 s), badges (+0.2 s), with each badge rising on its own 0.06 s after the last.
- These groups trigger at 26% up from the bottom of the viewport. Everything else triggers at 12%.

### Scroll-linked

- Experience pin, role switching and progress rules; the About card parallax over Experience; the What I do background shift; the header hide and theme. All are read from scroll position in the loop, never from scroll events.

### Reduced motion

- No reveal circle, no text splits or rises, no WebGL simulation (one still frame of each field), no colour fills (cells show final colours), no menu circle (opens instantly), no Lenis (native scroll). Every element shows its final state. Only colour and opacity changes remain.

## Next.js architecture

Use the App Router with one statically rendered page. Every section is a Server Component that renders its full HTML (content, links, final values). Motion and WebGL attach from small client components that hold no content of their own. With JavaScript off, the page is complete and readable.

&#91;embedded content: page architecture · 4 layers\]

Only the provider and the four islands run on the client; the sections ship as HTML.

```
app/
  layout.tsx            fonts (next/font/local), tokens.css, metadata, favicon, theme-color
  page.tsx              section order
  globals.css           tokens, base, section shells (.vn-sec, .vn-h2)
components/
  sections/             Hero, WhatIDo, Impact, Experience, About, Contact  (server)
  chrome/               Header, Menu, Logo, Clock                          (client where interactive)
  ui/                   CtaButton, Badge, SquareDot, Underline, SectionHeading
motion/
  MotionProvider.tsx    one rAF loop, Lenis, tween runner, reduced-motion flag  (client)
  useReveal.ts          split + rise + warp, group sequencing
  useCoverParallax.ts   Experience/About card
  useHeaderTheme.ts     hide-on-scroll + theme by section
webgl/
  core/                 context, programs, glTexture, onceInView, dispose
  water/                RippleSim, WaterField, shaders (surf, live, domText, works)
  wash/                 WashField + shader
  gradient/             GradientField + shader
  islands/              HeroWater, WorksWater, ExperienceBand, GradientCanvas  (client, dynamic, ssr: false)
content/
  site.ts               all copy, roles, disciplines, figures, links (typed)
```

**Component rules**

- Content lives in `content/site.ts`, not in components, so copy edits never touch layout.
- Reusable pieces: `SectionHeading` (accent first letter plus `--t-display`), `Badge`, `CtaButton` (sweep hover), `SquareDot` (coral motif), `ColorCell` (wavy fill), `Underline`. The canvas repeated these inline, and the build should not.
- WebGL islands load with `next/dynamic` and `ssr: false`, mount when their section is within 120 px of the viewport, and unmount cleanly. No `window` access during render.
- One `MotionProvider` at the root owns the loop and Lenis. Hooks register callbacks with it; nothing else calls requestAnimationFrame.
- Cell palette, breakpoints and water settings live in one typed `config.ts`, mirroring the canvas's `WATER_CFG`, so tuning stays in one place.
- TypeScript strict. Styling uses CSS Modules or plain CSS with tokens. No Tailwind utility soup for the bespoke parts; token utilities are fine if the team prefers them.

## Accessibility, SEO and performance

Target WCAG 2.2 AA, a fully server-rendered page, and no regression from WebGL on LCP or CLS.

**Accessibility**

- Landmarks: header, nav, main, one section per area labelled by its heading, footer. One h1 (the name), then h2 per section, h3 per discipline and role.
- All animated or WebGL-drawn text stays in the DOM and readable; canvases are `aria-hidden`.
- Menu: `role="dialog"`, `aria-modal`, focus trap, Esc, focus return; Menu button `aria-expanded` and `aria-controls`. Header logo labelled "Vishnu Nadh, home".
- Anchor links scroll to a section's place in the page, not its sticky box (held sections are measured by their wrapper). Focus moves to the section, which has `tabindex="-1"`.
- Focus rings: 2 px coral, offset 3–6 px. Touch targets at least 44 px.

**SEO**

- Title "Vishnu Nadh · Frontend engineer & creative developer"; the meta description from the canvas; canonical URL; Open Graph and Twitter cards (a 1200×630 image in the hero style); `theme-color` #0A4A50.
- JSON-LD `Person` (name, jobTitle, address Bengaluru, sameAs LinkedIn and Instagram, email) and `WebSite`.
- Static generation, sitemap.xml, robots.txt, and llms.txt if you keep that practice.

**Performance budget**

| Metric | Target |
| --- | --- |
| LCP (hero name text) | < 2.0 s on 4G mid-range |
| CLS | < 0.05 (reserve picture boxes; fonts with `size-adjust` fallbacks) |
| INP | < 200 ms |
| First-load JS | < 120 kB gzip, excluding the lazy WebGL islands |
| WebGL contexts live at once | ≤ 3 |
| Idle GPU | 0 draws when nothing moves (water settled, sections off-screen) |

The canvas used about six WebGL contexts at peak. Keep the menu gradient and Contact band context on only while visible, and consider folding the hero wash into the hero water context, which would make the hero one context instead of two.

## Build order and acceptance

Build in this order and review against the canvas after each step at 1440, 820 and 390 px. Motion and WebGL come last, so the static page is right first.

1. Tokens, fonts, section shells, and every section's static layout and copy (no JS).
2. Header (theme, hide on scroll), menu (without the circle first), anchor scrolling, Lenis and the motion provider.
3. Text reveals, the hero entry, Impact counters, the Experience pin and role switching, the About parallax, the What I do colour fills.
4. The opening reveal and the menu circle (CSS masks first, then the water rim).
5. WebGL: wash, then the water sim with settle, then the Experience band, gradients, the hero name in water, and the What I do pictures.
6. Reduced motion, accessibility pass, SEO tags, performance budget.

**Acceptance checklist**

- [ ] Screenshots at 1440, 820 and 390 px match the canvas section by section.
- [ ] Nothing scrolls sideways on phones.
- [ ] With JavaScript off, every section's content is present and readable.
- [ ] Reduced motion shows every final state with no movement.
- [ ] Hero name at rest is pixel-matched to the DOM text, and bends with an RGB fringe under the cursor.
- [ ] Pictures ripple under the cursor with straight edges; touch shows plain images.
- [ ] The GPU is idle 8 s after the last cursor movement with Experience off-screen.
- [ ] No coral or bloom flash before the opening reveal on a cold load.
- [ ] All nav and menu links land at the top of the right section, including Back to top.
- [ ] Lighthouse: no console errors, and LCP, CLS and INP within budget.

**Open items**

- Pictures: you will optimise them last. Plan for about 1400 px wide AVIF/WebP with `srcset`. The first picture also feeds the Experience band texture, so keep a 1024 px version for that.
- Fonts: confirm the licences for Neue Montreal and Roxborough CF on the public site, and subset them to Latin.
- Open Graph image: not designed yet.
