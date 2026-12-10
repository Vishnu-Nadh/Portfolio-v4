/** The site's square dot motif (7px). `coral` fills it with the accent; otherwise it takes the text colour. */
export default function SquareDot({ coral = false, pulse = false }: { coral?: boolean; pulse?: boolean }) {
  const cls = ["vn-dot", coral && "is-coral", pulse && "vn-pulse"].filter(Boolean).join(" ");
  return <span className={cls} aria-hidden="true" />;
}
