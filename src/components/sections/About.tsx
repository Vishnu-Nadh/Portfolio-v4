import { Fragment, type ReactNode } from "react";
import { about } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";

/** The text with each phrase that occurs in it wrapped by `wrap` (given the phrase and its index in `phrases`). */
function marked(text: string, phrases: readonly string[], wrap: (p: string, i: number) => ReactNode): ReactNode[] {
  const hits = phrases
    .map((p, i) => ({ p, i, at: text.indexOf(p) }))
    .filter((h) => h.at >= 0)
    .sort((a, b) => a.at - b.at);
  const out: ReactNode[] = [];
  let pos = 0;
  hits.forEach((h) => {
    if (h.at < pos) return;
    if (h.at > pos) out.push(text.slice(pos, h.at));
    out.push(<Fragment key={h.at}>{wrap(h.p, h.i)}</Fragment>);
    pos = h.at + h.p.length;
  });
  if (pos < text.length) out.push(text.slice(pos));
  return out;
}

/** A list under an underlined heading: "Currently exploring", Recognition, Education (bullets set in on view). */
function AboutList({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="ab-list">
      <h3 data-lines="" className="ab-ul">
        {heading}
      </h3>
      <ul className="ab-items">{children}</ul>
    </div>
  );
}

/**
 * About, on paper: the statement (its two ideas marked: the first plainly, the second in the accent face), the two
 * paragraphs in the right half with their key phrases in bold, then three lists side by side (one column below 1024px).
 */
export default function About() {
  return (
    <section id="about" className="vn-sec ab" aria-labelledby="ab-title">
      <SectionHeading id="ab-title" text={about.heading} />
      <p className="ab-lead" data-ab-lead="">
        {marked(about.lead, about.leadMarks, (p, i) => (
          <span className={i ? "ab-s" : "ab-l"}>{p}</span>
        ))}
      </p>
      <div className="ab-copy">
        {about.body.map((t) => (
          <p key={t} data-lines="" className="ab-body">
            {marked(t, about.bodyMarks, (p) => (
              <strong className="ab-k">{p}</strong>
            ))}
          </p>
        ))}
      </div>
      <div className="ab-grid">
        <AboutList heading={about.exploringLabel}>
          {about.exploring.map((t) => (
            <li key={t} data-lines="">
              {t}
            </li>
          ))}
        </AboutList>
        {[about.recognition, about.education].map((l) => (
          <AboutList key={l.heading} heading={l.heading}>
            {l.items.map((item) => (
              <li key={item.title} data-lines="">
                {item.title}
                <small>{item.note}</small>
              </li>
            ))}
          </AboutList>
        ))}
      </div>
    </section>
  );
}
