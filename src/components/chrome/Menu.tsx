import { menuNav, person, social } from "@/content/site";
import Clock from "./Clock";
import MenuController from "./MenuController";

/** Menu sheet (dialog). Hidden until opened; open/close, focus trap and the reveal circle attach in the motion layer. */
export default function Menu() {
  return (
    <div className="vn-menu" data-menu="" id="vn-menu" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="mn-scrim" data-menu-scrim="" />
      <div className="mn-sheet" data-menu-sheet="" data-cursor="dark">
        <div className="mn-bg" aria-hidden="true" />
        <div className="mn-body">
          <div className="mn-top">
            <button type="button" className="mn-x" data-menu-close="">
              <span />
              Close
            </button>
          </div>
          <ul className="mn-list">
            {menuNav.map((l, i) => (
              <li key={l.href}>
                <a className="mn-a" href={l.href}>
                  <span className="mn-i">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mn-w">
                    <span className="mn-in" data-mn-in="">
                      <span className="mn-t" data-t={l.label}>
                        {l.label}
                      </span>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className="mn-foot" data-mn-foot="">
            <a className="mn-fl" href={person.mailto}>
              {person.email}
            </a>
            <div>
              <a className="mn-fl" href={social.linkedin.href} target="_blank" rel="noopener">
                {social.linkedin.label}
              </a>
              <a className="mn-fl" href={social.github.href} target="_blank" rel="noopener">
                {social.github.label}
              </a>
              <a className="mn-fl" href={social.instagram.href} target="_blank" rel="noopener">
                {social.instagram.label}
              </a>
              <span className="mn-clock">
                {person.location} <Clock /> {person.timeZoneLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
      <MenuController />
    </div>
  );
}
