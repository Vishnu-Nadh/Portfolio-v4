import { impact, type Figure } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";

function Row({ f, lead }: { f: Figure; lead: boolean }) {
  return (
    <div className={`im-row ${lead ? "im-lead" : "im-sub"}`} data-im-row="">
      <div className="im-lock">
        <p className="im-fig" aria-hidden="true">
          <span data-count={f.value}>{f.value}</span>
        </p>
        <div className="im-side">
          <span className="im-plus" aria-hidden="true">
            +
          </span>
          <h3 data-lines="" className="im-label">
            <span className="vn-sr">{`${f.value}+ `}</span>
            {f.label}
          </h3>
        </div>
      </div>
      <p data-lines="" className="im-desc">
        {f.description}
      </p>
    </div>
  );
}

/** Impact: four figures, the first as the lead (left), the other three stacked on the right. Final values in the HTML. */
export default function Impact() {
  const [first, ...rest] = impact.figures;
  return (
    <section id="impact" className="vn-sec im" aria-labelledby="im-title">
      <SectionHeading id="im-title" text={impact.heading} />
      <Row f={first} lead />
      <div className="im-subs">
        {rest.map((f) => (
          <Row key={f.label} f={f} lead={false} />
        ))}
      </div>
    </section>
  );
}
