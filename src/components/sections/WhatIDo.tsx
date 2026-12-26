import type { ReactNode } from "react";
import { whatIDo } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";
import Badges from "@/components/ui/Badges";

type D = (typeof whatIDo.disciplines)[number];

const Sub = ({ d }: { d: D }) => (
  <p data-lines="" className="sh-sub">
    {d.subtitle}
  </p>
);
const Desc = ({ d }: { d: D }) => (
  <p data-lines="" className="sh-desc">
    {d.description}
  </p>
);
const Proof = ({ d }: { d: D }) => (
  <ul className="wd-proof" data-lines="" aria-label="Highlights">
    {d.highlights.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

/**
 * Each sheet splits its copy for its own composition: sheet 1 the copy, then the tools; sheets 2 and 4 the subtitle and
 * description, then the highlights and tools; sheet 3 one column.
 */
function Copy({ d, i }: { d: D; i: number }): ReactNode {
  if (i === 2)
    return (
      <>
        <Sub d={d} />
        <Desc d={d} />
        <Proof d={d} />
        <Badges items={d.tools} />
      </>
    );
  return i === 0 ? (
    <>
      <div className="sh-a">
        <Sub d={d} />
        <Desc d={d} />
        <Proof d={d} />
      </div>
      <div className="sh-b">
        <Badges items={d.tools} />
      </div>
    </>
  ) : (
    <>
      <div className="sh-a">
        <Sub d={d} />
        <Desc d={d} />
      </div>
      <div className="sh-b">
        <Proof d={d} />
        <Badges items={d.tools} />
      </div>
    </>
  );
}

/**
 * What I do: four sheets, each its own composition (picture, the word with its coral full stop, the copy). As a plain
 * page they follow one another; from 1024px with motion the motion layer pins them into one stage (.is-pinned), where
 * `.sh-over` holds a paper copy of each word, seen only through its picture. Sheets 2 and 4 are dark ground.
 */
export default function WhatIDo() {
  const ds = whatIDo.disciplines;
  return (
    <section id="what" className="vn-sec wd" data-wd="" aria-labelledby="wd-title">
      <div className="wd-pin">
        {ds.map((d, i) => (
          <article key={d.id} className={`sh sh-${i + 1}`} data-wd-panel="" aria-labelledby={d.id} data-cursor={i % 2 ? "dark" : undefined}>
            {i === 0 && <SectionHeading id="wd-title" text={whatIDo.heading} className="vn-h2 sh-h2" />}
            <div className="wd-media" data-wd-media="">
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
            <span className="sh-num" data-sh-num="" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="sh-word" id={d.id}>
              <span className="sh-w">{d.title}</span>
            </h3>
            <div className="sh-txt">
              <Copy d={d} i={i} />
            </div>
          </article>
        ))}
        <div className="sh-over" aria-hidden="true">
          {ds.map((d, i) => (
            <div key={d.id} className={`sh-win sh-win-${i + 1}`}>
              <span className="sh-w">{d.title}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
