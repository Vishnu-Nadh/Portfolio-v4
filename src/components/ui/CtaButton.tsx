import { ArrowIcon } from "./icons";

/** Coral CTA link with the ink arrow tile; a deep-teal block sweeps across on hover (CSS). */
export default function CtaButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="vn-cta" data-ripple="" href={href}>
      {children}
      <span className="vn-cta-ic" aria-hidden="true">
        <ArrowIcon />
      </span>
    </a>
  );
}
