import type { ReactNode } from "react";
import { about } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";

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
 * About: theme gradient over a teal background; the lead, then a grid of four cells: the two paragraphs, "Currently
 * exploring", Recognition and Education (two rows of two on wide screens, one column on phones).
 */
export default function About() {
  return (
    <section id="about" className="vn-sec ab" data-cursor="dark" aria-labelledby="ab-title">
      <SectionHeading id="ab-title" text={about.heading} />
      <p data-lines="" className="ab-lead">
        {about.lead}
      </p>
      <div className="ab-grid">
        <div>
          {about.body.map((t) => (
            <p key={t} data-lines="" className="ab-body">
              {t}
            </p>
          ))}
        </div>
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
