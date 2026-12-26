import { experience } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";
import Badges from "@/components/ui/Badges";

/**
 * Experience: roles stacked in plain flow, newest first. `.xp-way` is the light's route for the motion layer (hidden in
 * the plain page): the year, the path, a mark for each earlier company, then one for each promotion, oldest first.
 */
export default function Experience() {
  const roles = experience.roles,
    earlier = roles.filter((r) => !r.promotions).length,
    steps = roles.flatMap((r) => (r.promotions ? [...r.promotions.steps].reverse() : []));
  return (
    <section id="work" className="vn-sec xp" data-xp="" data-cover-held="" aria-labelledby="xp-title">
      <div className="xp-stage">
        <div className="xp-way" aria-hidden="true">
          <p className="xw-year" data-xw-year="">
            {roles[roles.length - 1].yr}
          </p>
          <svg className="xw-svg" focusable="false">
            <g>
              <path className="xw-b" />
              <path className="xw-p" />
            </g>
          </svg>
          {Array.from({ length: earlier }, (_, i) => (
            <i key={i} className="xw-n" />
          ))}
          {steps.map((s) => (
            <i key={s.title} className="xw-n">
              <span>
                {s.title}
                <b>{s.date}</b>
              </span>
            </i>
          ))}
          <i className="xw-sq" data-xw-sq="" />
        </div>
        <div className="xp-side">
          <SectionHeading id="xp-title" text={experience.heading} />
          <ol className="xp-index" aria-label="Roles">
            {roles.map((r, i) => (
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
          {roles.map((r) => (
            <article key={r.id} className="xp-item" data-xp-item="" data-yr={r.yr} aria-labelledby={r.id}>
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
