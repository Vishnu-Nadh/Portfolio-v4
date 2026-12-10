import { Fragment } from "react";

/**
 * Text pre-split into unbreakable words of single-letter inline blocks, each tagged `data-l` so the hero entry can
 * rise them. Purely visual: the caller marks it aria-hidden and keeps the plain text for screen readers.
 * `accentFirst` sets the first letter in Roxborough CF.
 */
export default function SplitText({ text, line, accentFirst = false }: { text: string; line: string; accentFirst?: boolean }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, wi) => (
        <Fragment key={wi}>
          {wi > 0 && " "}
          <span className="vn-word">
            {Array.from(w).map((ch, ci) => (
              <span key={ci} data-l={line} className={accentFirst && wi === 0 && ci === 0 ? "vn-ch vn-acc" : "vn-ch"}>
                {ch}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </>
  );
}
