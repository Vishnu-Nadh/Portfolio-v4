import { impact } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";

/**
 * Impact: four figures. As a plain page they sit in a grid, final values in the HTML. With motion (.is-live) the stage
 * holds still: one canvas of 300 squares regroups into each figure, the running number (`.im-num`) counts along, and
 * the items take turns beside it.
 */
export default function Impact() {
  return (
    <section id="impact" className="vn-sec im" data-im="" aria-labelledby="im-title">
      <div className="im-pin">
        <canvas data-im-cv="" aria-hidden="true" />
        <SectionHeading id="im-title" text={impact.heading} />
        <p className="im-num" data-im-num="" aria-hidden="true">
          <span data-im-val="" />
          <span className="im-plus">+</span>
        </p>
        <div className="im-items">
          {impact.figures.map((f) => (
            <article key={f.label} className="im-item" data-im-item={f.value}>
              <p className="im-fig" aria-hidden="true">
                {f.value}
                <span className="im-plus">+</span>
              </p>
              <h3 data-lines="" className="im-label">
                <span className="vn-sr">{`${f.value}+ `}</span>
                {f.label}
              </h3>
              <p data-lines="" className="im-desc">
                {f.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
