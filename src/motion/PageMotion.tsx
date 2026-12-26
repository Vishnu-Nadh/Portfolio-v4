"use client";

import { useEffect } from "react";
import { STAGE_PINNED } from "@/config";
import { useMotion } from "./MotionProvider";
import { HeroMotion } from "./hero";
import { Impact } from "./impact";
import { openingReveal } from "./opening";
import { Reveals } from "./reveal";
import { Stage } from "./stage";
import { aboutLead, aboutUnderline, ContactTide, CoverParallax } from "./sections";
import { Way } from "./way";

/** document.fonts.load for a family list held in a CSS variable (next/font's generated names). */
function loadFont(varName: string) {
  const fam = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return fam ? document.fonts.load("400 100px " + fam) : Promise.resolve([]);
}

/**
 * The page's motion: hero entry and fits, Impact, Experience, the About slide-over, About's underline, the text
 * reveals, then the hero and What I do stage (it reveals its sheets with the split text). Once fonts are in (or 350ms), the
 * opening reveal runs and starts the hero entry. Holds no content; renders nothing.
 */
export default function PageMotion() {
  const m = useMotion();
  useEffect(() => {
    const root = document.getElementById("top");
    if (!root) return;
    const offs: (() => void)[] = [];
    let dead = false,
      cancelReveal = () => {};

    const hero = new HeroMotion(m, root);
    m.setHero(hero);
    offs.push(hero.prepare());

    const rv = new Reveals(m);
    const stage = new Stage(m, hero, rv);
    const impact = new Impact(m, rv, stage);
    const covers = new CoverParallax(m);
    const tide = new ContactTide(m, rv);
    const xpSec = document.querySelector<HTMLElement>("[data-xp]");
    const work = xpSec ? new Way(m, xpSec, rv, covers) : null;

    const remeasure = () => {
      hero.measure();
      stage.measure();
      impact.measure();
      work?.measure();
      covers.measure();
      tide.measure();
    };
    // fonts first (or 350ms, whichever is sooner), then the fits, the opening reveal and the entry; the fits run again
    // once fonts land
    const fl = document.fonts
      ? Promise.all([loadFont("--font-neue"), loadFont("--font-rox")]).then(() => document.fonts.ready).catch(() => {})
      : Promise.resolve();
    // The reference makes its WebGL fields synchronously before this race starts, so its reveal always has the hero
    // water (the rim) and never compiles shaders mid-way. Here the hero water is a lazy island: wait for it first (when
    // the hero is near view and motion is on; at most 2.5s), then the reference's race: fonts, or 350ms.
    const b = root.getBoundingClientRect(),
      heroNear = b.bottom > -120 && b.top < window.innerHeight + 120;
    const gl = m.reduce || !heroNear ? Promise.resolve() : Promise.race([m.whenHeroWater(), new Promise((r) => setTimeout(r, 2500))]);
    gl.then(() => Promise.race([fl, new Promise((r) => setTimeout(r, 350))])).then(() => {
      if (dead) return;
      remeasure();
      cancelReveal = openingReveal(m, () => hero.start());
    });
    fl.then(() => {
      if (!dead) remeasure();
    });

    offs.push(impact.init());
    if (work) offs.push(work.init());
    offs.push(covers.init());
    offs.push(aboutUnderline(m));
    offs.push(aboutLead(m));
    // the held stages reveal their own text: What I do its sheets, Impact its heading and each figure in turn
    const held = window.matchMedia(STAGE_PINNED).matches;
    rv.init(
      (el) => !!((held && el.closest("[data-wd]")) || (!impact.dead && el.closest("[data-im]")) || (work && work.pinned && el.closest("[data-xp-item]")) || (!m.reduce && el.closest("[data-ct]"))),
      held,
    );
    offs.push(() => rv.dispose());
    offs.push(tide.init()); // after the split: it may reveal at once (reloaded at the foot)
    offs.push(stage.init());
    if (work && work.pinned && work.on >= 0) work.reveal(xpSec!.querySelectorAll<HTMLElement>("[data-xp-item]")[work.on]);

    const ro = new ResizeObserver(() => {
      hero.measure();
      stage.measure();
    });
    ro.observe(root);
    // a resize that changes neither the width nor the stage height (100svh) is a phone's address bar moving: ignored
    let szk = document.documentElement.clientWidth + "x" + m.sv();
    const onResize = () => {
      m.svReset();
      const k = document.documentElement.clientWidth + "x" + m.sv();
      if (k === szk) return;
      szk = k;
      stage.measure();
      impact.measure();
      work?.measure();
      covers.measure();
      tide.measure();
    };
    window.addEventListener("resize", onResize);

    return () => {
      dead = true;
      cancelReveal();
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      hero.dispose();
      offs.forEach((f) => f());
      m.setHero(null);
    };
  }, [m]);
  return null;
}
