import { experience } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";
import Badges from "@/components/ui/Badges";

/** Experience: roles stacked in plain flow; on desktop the motion layer pins the stage and switches roles in place. */
export default function Experience() {
  return (
    <section id="work" className="vn-sec xp" data-xp="" data-cover-held="" aria-labelledby="xp-title">
      <div className="xp-stage">
        <div className="xp-side">
          <SectionHeading id="xp-title" text={experience.heading} />
          <ol className="xp-index" aria-label="Roles">
            {experience.roles.map((r, i) => (
              <li key={r.id}>
                <button type="button" className="xp-go" data-ripple="" data-xp-go={i}>
                  <span className="xp-go-name">{r.company}</span>
                  <span className="xp-go-years">{r.years}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="xp-items">
          {experience.roles.map((r) => (
            <article key={r.id} className="xp-item" data-xp-item="" aria-labelledby={r.id}>
              <h3 className="xp-title" data-lines="" data-warp="" id={r.id}>
                {r.title}
              </h3>
              <p className="xp-meta" data-lines="">
                {r.company} <span aria-hidden="true">·</span> {r.dates} <span aria-hidden="true">·</span> {r.duration}
              </p>
              <p className="xp-summary" data-lines="">
                {r.summary}
              </p>
              {r.promotions && (
                <>
                  <p className="xp-path-h" data-lines="">
                    {r.promotions.heading}
                  </p>
                  <ol className="xp-path" data-lines="" aria-label={`Roles at ${r.company}`}>
                    {r.promotions.steps.map((s) => (
                      <li key={s.title}>
                        <span>{s.title}</span>
                        <span>{s.date}</span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
              <Badges items={r.tools} />
            </article>
          ))}
        </div>
      </div>
      <div className="vn-dim" aria-hidden="true" data-cover-dim="" />
    </section>
  );
}
