# Vishnu Nadh portfolio: Next.js build

You are building a Next.js site that copies an approved design exactly. This is a port of an existing design, not a redesign.

## Sources of truth (in priority order)

1. `reference/Hero-v2.dc.html`: the approved design as one file. It holds every value: CSS, copy, shader code, timings. When anything disagrees, this file wins. Flag the difference; don't choose.
2. `docs/design-guide.md`: the build guide covering tokens, sections, WebGL, motion, architecture, a11y/SEO/performance and build order. Read it fully before writing code.
3. `reference/screens/`: what each section should look like at 1440, 820 and 390 px. File names are `<width>-<n>-<section id>.png`.

## How to read the reference file

It is a Claude Design canvas file, not a normal page:

- The `<helmet>` block holds the page CSS.
- `data-props` JSON holds the tunable values.
- `class Component extends DCLogic` holds all the runtime JS.
- `{{name}}` holes are template slots.
- `/_blob/<id>` URLs are uploaded assets. The table below maps each one to its file here.

Port the logic out of it. Do not ship the DCLogic runtime, holes or props.

| Blob id | File here |
| --- | --- |
| fd7b1e0e018b12d97ead41760a5bffdc | `public/fonts/NeueMontreal-Light.otf` (300) |
| d522e79bcaf59a5aaa87681b7b647001 | `public/fonts/NeueMontreal-Regular.otf` (400) |
| e6e37e8a23992065436d683330db03c8 | `public/fonts/NeueMontreal-Medium.otf` (500) |
| 4dfda1d5c28498b7bbfcf440bc3ad044 | `public/fonts/RoxboroughCF-Regular.ttf` (400) |
| 6c2db7487ed022bd9ccc226afde32c48 | `public/images/what-architecture.webp` (also the Experience band texture) |
| b0d9d1cebe30f07828de18c3a32f2547 | `public/images/what-performance.webp` |
| 5798d652bba9fba739cd0693a37d9c15 | `public/images/what-uiux.webp` |
| f371adc8aba004a1a46cb4a910386771 | `public/images/what-intelligence.webp` |
| 070607a904850b3d620a738202e9d0fd | Lenis 1.3.30: install `lenis@1.3.30` from npm (`vendor/` keeps the exact build for reference) |

`public/brand/vn-favicon.svg` is the logo and favicon.

## Rules

- Follow the guide's build order. Finish and check one step before starting the next. After each step, compare against `reference/screens` at all three widths and report the differences.
- Copy shader source, constants, easing curves and timings verbatim from the reference. Do not "simplify" or retune them.
- No three.js, GSAP or Framer Motion. Use raw WebGL, Lenis, and one rAF loop.
- Content lives in `content/site.ts`. Sections are Server Components. Motion and WebGL run in client islands (`next/dynamic`, `ssr: false`).
- Every effect has a reduced-motion path and a no-WebGL fallback. Text always stays real DOM text.
- Out of scope until the owner asks: image optimisation (keep the webp files as they are and reserve their boxes), the Open Graph image, and any new effects.
- If something in the reference can't be ported as-is, stop and ask. Don't substitute.
