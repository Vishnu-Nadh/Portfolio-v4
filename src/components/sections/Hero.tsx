import { Fragment } from "react";
import { hero, person, social, whatIDo } from "@/content/site";
import SplitText from "@/components/ui/SplitText";
import CtaButton from "@/components/ui/CtaButton";
import { GitHubIcon, InstagramIcon, LinkedInIcon } from "@/components/ui/icons";
import { premask } from "@/components/ui/premask";
import { fitName } from "@/motion/fit";

// The name is fitted by measurement (motion/fit.ts). Run once here, as the hero is parsed and before first paint, and
// again when the fonts are in, so the fit made after hydration finds nothing to change (no layout shift). Same
// function: its compiled source is inlined. The elements it writes styles on are marked suppressHydrationWarning. The motion layer's own fits (resize, fonts) follow as before.
const FIT_NOW = `(function(){var r=document.getElementById("top");if(!r)return;var f=${fitName.toString()};var go=function(){try{f(r,r.querySelector("h1"),r.querySelector("[data-desc]"))}catch(e){}};go();if(document.fonts)document.fonts.ready.then(go)})()`;

/**
 * Hero (#top): CSS blooms (no-WebGL fallback), the name group and the description with its actions. `data-rev` and the
 * premasks hold everything behind the opening reveal's circle until motion/opening.ts runs it. `.pt` is the full stop's
 * opening: the first What I do picture, closed (clip-path) until the scroll opens it.
 */
export default function Hero() {
  const pic = whatIDo.disciplines[0].image;
  return (
    <section className="vn-sec hero" id="top" aria-label="Introduction" data-rev="">
      <div className="vn-fb" aria-hidden="true" data-premask="" style={premask("--vr2")} />

      <div className="vn-name" data-premask="" style={premask("--vr")} suppressHydrationWarning>
        <h1 suppressHydrationWarning>
          <span className="vn-sr">{`${person.name}, ${person.role}`}</span>
          <span className="vn-l1" aria-hidden="true">
            <SplitText text={person.first} line="1" accentFirst />
          </span>
          <span className="vn-l2" aria-hidden="true">
            <span className="vn-nblk" data-nblk="">
              <i className="nb-c" />
              <i className="nb-k" />
            </span>
            <SplitText text={person.last} line="2" accentFirst />
            <span className="vn-base" data-baseline="" />
          </span>
          <span className="vn-role" aria-hidden="true" suppressHydrationWarning>
            {person.roleLines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                <SplitText text={l} line="0" />
              </Fragment>
            ))}
          </span>
        </h1>
      </div>

      <div className="vn-desc" data-desc="" data-premask="" style={premask("--vr")} suppressHydrationWarning>
        <p>
          <span className="vn-sr">{hero.intro}</span>
          <span aria-hidden="true">
            <SplitText text={hero.intro} line="t" />
          </span>
        </p>
        <div className="vn-act" data-fx-in="">
          <CtaButton href={person.mailto}>{hero.cta}</CtaButton>
          <nav className="vn-social" aria-label="Social">
            <a href={social.linkedin.href} target="_blank" rel="noopener" aria-label={social.linkedin.label} data-ripple="" className="vn-lk">
              <LinkedInIcon />
            </a>
            <a href={social.github.href} target="_blank" rel="noopener" aria-label={social.github.label} data-ripple="" className="vn-lk">
              <GitHubIcon />
            </a>
            <a href={social.instagram.href} target="_blank" rel="noopener" aria-label={social.instagram.label} data-ripple="" className="vn-lk">
              <InstagramIcon />
            </a>
          </nav>
        </div>
      </div>

      <div className="pt" data-pt="" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pic.src} width={pic.width} height={pic.height} alt="" loading="eager" fetchPriority="low" decoding="async" data-pt-img="" />
        <i data-pt-c="" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: FIT_NOW }} />
    </section>
  );
}
