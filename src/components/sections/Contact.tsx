import { contact, person, social } from "@/content/site";
import SectionHeading from "@/components/ui/SectionHeading";
import { ArrowIcon } from "@/components/ui/icons";
import Clock from "@/components/chrome/Clock";
import ContactCopy from "./ContactCopy";

/** Contact: "Say hello", the address, actions, and the water band with the footer on it. */
export default function Contact() {
  const [user, domain] = person.email.split("@");
  return (
    <section id="contact" className="vn-sec ct" data-ct="" aria-labelledby="ct-title">
      <div className="ct-main">
        <SectionHeading id="ct-title" text={contact.heading} className="ct-title" />
        <div className="ct-body">
          <p data-lines="" className="ct-lead">
            {contact.lead}
          </p>
          <div>
            <p data-lines="" className="ct-small">
              {contact.writeLabel}
            </p>
            <a data-lines="" data-ct-mail="" className="ct-mail" href={person.mailto}>
              {user}
              <wbr />@{domain}
            </a>
            <div className="ct-acts">
              <button type="button" className="vn-cta" data-ct-copy="" data-ripple="">
                <span data-ct-copy-label="">{contact.copyLabel}</span>
              </button>
              {[social.linkedin, social.github, social.instagram].map((l) => (
                <a key={l.href} className="ct-lk" data-ripple="" href={l.href} target="_blank" rel="noopener">
                  {l.label}
                  <ArrowIcon />
                </a>
              ))}
              <span className="vn-sr" role="status" aria-live="polite" data-ct-status="" />
            </div>
          </div>
        </div>
      </div>
      <div className="ct-water" data-ct-water="" data-cursor="dark" aria-hidden="true" />
      <footer className="ct-foot">
        <span>
          {person.location} <Clock /> {person.timeZoneLabel}
        </span>
        <span>{contact.credit}</span>
        <nav aria-label="Footer">
          <a className="ct-fl" href={social.linkedin.href} target="_blank" rel="noopener">
            {social.linkedin.label}
          </a>
          <a className="ct-fl" href={social.github.href} target="_blank" rel="noopener">
            {social.github.label}
          </a>
          <a className="ct-fl" href={`mailto:${person.email}`}>
            {contact.emailLabel}
          </a>
          <a className="ct-fl" href="#top">
            {contact.backToTop} <span aria-hidden="true">↑</span>
          </a>
        </nav>
      </footer>
      {/* torn shoreline for the band's static (no-WebGL) fill */}
      <svg className="ct-svg" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="ct-shore" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.03" numOctaves="3" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="46" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </svg>
      <ContactCopy />
    </section>
  );
}
