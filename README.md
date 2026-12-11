# vishnunadh.com

Personal portfolio of Vishnu Nadh: one page built with Next.js. Its effects are raw WebGL shaders and smooth scrolling, with no animation libraries.

## Getting started

Requires Node 20.9 or later.

```bash
npm install
npm run dev      # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

### Environment

| Variable | Default | Used for |
| --- | --- | --- |
| `SITE_URL` | `https://www.vishnunadh.com` | Canonical URL, sitemap, robots, structured data and `llms.txt`. Set it at build time for a preview deployment. |

## Stack

- Next.js 16 (App Router, Cache Components) and React 19, TypeScript in strict mode
- [Lenis](https://github.com/darkroomengineering/lenis) 1.3.30 for smooth scrolling
- WebGL2 with a WebGL1 fallback, written by hand: no three.js, GSAP or Framer Motion
- One `requestAnimationFrame` loop drives all motion and rendering

## Project layout

```
src/
  app/            routes: page, layout, robots, sitemap, llms.txt, OG and Twitter images
  content/site.ts all copy, links and images: edit content here
  config.ts       tunable constants: motion timings, shader settings, breakpoints, max width
  components/
    sections/     page sections (Server Components)
    chrome/       header, menu, clock
    ui/           small shared pieces
  motion/         scroll engine, reveals, text fitting, section animations (client)
  webgl/
    core/         WebGL helpers (async shader compile, programs, buffers)
    water/        water ripple field: hero, works list, Experience band
    wash/         hero colour wash
    gradient/     menu and section gradient field
    islands/      client components that mount each effect
  styles/         tokens, base, chrome, hero and section CSS
  lib/            fonts, SEO (JSON-LD), OG image, colour helpers
public/
  fonts/          Neue Montreal (300/400/500), Roxborough CF
  images/         What I do images (also the band texture: architecture.webp)
  brand/          logo / favicon
```

## How it fits together

- **Content stays HTML.** Every section renders on the server, and all text is real DOM text. Motion and WebGL load afterwards as client islands (`next/dynamic`, `ssr: false`), so the page works and reads correctly without them.
- **One loop.** `motion/engine.ts` runs Lenis and every frame callback from a single rAF loop. It stops drawing when nothing is moving.
- **Shaders compile off the main thread.** Shaders compile in the background where the browser supports it (`KHR_parallel_shader_compile`). Each effect exposes a `ready` promise and starts only once it resolves. Until then a CSS fallback shows: the menu circle and the Experience band gradient.
- **Fallbacks.** With `prefers-reduced-motion`, effects are static or skipped. Without WebGL, the CSS backgrounds stay in place.
- **Hero text fit.** An inline script sizes the hero name before first paint to avoid layout shift, then runs again once the fonts load.

## Budgets

- First-load JS under about 145 kB gzip
- CLS under 0.1, desktop and mobile
- No axe violations, touch targets at least 24 px

## Editing

- **Copy, links, images:** `src/content/site.ts`
- **Colours, spacing, type scale:** `src/styles/tokens.css`. Content max width is `--content-max` (1600px), mirrored in `CONTENT_MAX` in `src/config.ts`.
- **Motion and shader settings:** `src/config.ts`

Images are served as they are: keep new ones as WebP and roughly the same size.
