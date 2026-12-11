import { person, primaryNav } from "@/content/site";
import SquareDot from "@/components/ui/SquareDot";
import Logo from "./Logo";
import Clock from "./Clock";
import HeaderController from "./HeaderController";
import { premask } from "@/components/ui/premask";

/** Fixed header: logo, status, clock; nav links and the Menu button. Theme and hide-on-scroll attach in the motion layer. */
export default function Header() {
  return (
    <header className="hd" data-hd="" data-rev="" data-theme="hero" data-premask="" style={premask("--vr")}>
      <Logo />
      <div className="hd-status">
        <span className="hd-avail">
          <SquareDot coral pulse />
          {person.status}
        </span>
        <span className="hd-loc">
          {person.location} <Clock /> {person.timeZoneLabel}
        </span>
      </div>
      <div className="vn-on-bloom hd-right" data-cursor="dark">
        <nav className="hd-nav" aria-label="Primary">
          {primaryNav.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <button type="button" className="hd-menu" data-menu-open="" aria-controls="vn-menu" aria-expanded="false">
          <span className="vn-dot" aria-hidden="true" />
          Menu
        </button>
      </div>
      <HeaderController />
    </header>
  );
}
