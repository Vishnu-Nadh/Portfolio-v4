import { about } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";

/** About: theme gradient (WebGL, later) over a teal background; lead, paragraph and "Currently exploring". */
export default function About() {
  return (
    <section id="about" className="vn-sec ab" data-cursor="dark" aria-labelledby="ab-title">
      <SectionHeading id="ab-title" text={about.heading} />
      <p data-lines="" className="ab-lead">
        {about.lead}
      </p>
      <div className="ab-grid">
        <p data-lines="" className="ab-body">
          {about.body}
        </p>
        <div className="ab-list">
          <h3 data-lines="" className="ab-ul">
            {about.exploringLabel}
          </h3>
          <ul className="ab-items">
            {about.exploring.map((t) => (
              <li key={t} data-lines="">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
