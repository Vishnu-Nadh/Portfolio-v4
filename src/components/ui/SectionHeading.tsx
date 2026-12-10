/** Section heading: the first letter in Roxborough CF, the rest in Neue Montreal at --t-display. */
export default function SectionHeading({ id, text, className = "vn-h2" }: { id: string; text: string; className?: string }) {
  return (
    <h2 id={id} className={className}>
      <span className="vn-acc">{text.charAt(0)}</span>
      {text.slice(1)}
    </h2>
  );
}
