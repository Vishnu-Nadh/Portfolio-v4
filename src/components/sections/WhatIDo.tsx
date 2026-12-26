import { whatIDo } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";
import Badges from "@/components/ui/Badges";

/** Cell colour per discipline, in order: forest, teal, stone, forest. */
const CELL = ["wd-c1", "wd-c2", "wd-c3", "wd-c1"];

/** What I do: heading, then four disciplines in a z-pattern grid (tablet up) or one column (phones). */
export default function WhatIDo() {
  return (
    <section id="what" className="vn-sec wd" data-wd="" aria-labelledby="wd-title">
      <div className="wd-stage">
        <div className="wd-head">
          <SectionHeading id="wd-title" text={whatIDo.heading} />
        </div>
        <div className="wd-track" aria-label="Four disciplines" role="region">
          {whatIDo.disciplines.map((d, i) => (
            <article key={d.id} className="wd-panel" data-wd-panel="" aria-labelledby={d.id}>
              <div className="wd-media" data-wd-media="">
                {/* Pictures stay unoptimised until the owner asks (CLAUDE.md); the cell reserves the box. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.image.src}
                  width={d.image.width}
                  height={d.image.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  data-wd-img=""
                  style={{ objectPosition: d.image.position }}
                />
              </div>
              {/* Final colour in the HTML (no-JS and reduced motion); the motion layer resets it to wait and fill. */}
              <div
                className={`wd-text ${CELL[i % CELL.length]}`}
                data-wd-text=""
                data-cursor={CELL[i % CELL.length] === "wd-c3" ? undefined : "dark"}
              >
                <h3 className="wd-title" data-lines="" data-warp="" id={d.id}>
                  {d.title}
                </h3>
                <p className="wd-sub" data-lines="">
                  {d.subtitle}
                </p>
                <p className="wd-desc" data-lines="">
                  {d.description}
                </p>
                <ul className="wd-proof" data-lines="" aria-label="Highlights">
                  {d.highlights.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <Badges items={d.tools} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
