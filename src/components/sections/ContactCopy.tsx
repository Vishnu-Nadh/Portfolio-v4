"use client";

import { useEffect } from "react";
import { contact, person } from "@/content/site";

/** Copy address (reference initContact): clipboard API with a selection fallback, announced politely. Renders nothing. */
export default function ContactCopy() {
  useEffect(() => {
    const sec = document.querySelector<HTMLElement>("[data-ct]");
    const btn = sec?.querySelector<HTMLButtonElement>("[data-ct-copy]"),
      lab = sec?.querySelector<HTMLElement>("[data-ct-copy-label]"),
      st = sec?.querySelector<HTMLElement>("[data-ct-status]"),
      mail = sec?.querySelector<HTMLElement>("[data-ct-mail]");
    if (!btn || !lab || !st) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const done = (ok: boolean) => {
      lab.textContent = ok ? contact.copied : contact.copyFallback;
      st.textContent = ok ? contact.copiedStatus : "";
      clearTimeout(t);
      t = setTimeout(() => {
        lab.textContent = contact.copyLabel;
        st.textContent = "";
      }, 2200);
    };
    const fallback = () => {
      try {
        const r = document.createRange();
        if (mail) r.selectNodeContents(mail);
        const s = getSelection();
        s?.removeAllRanges();
        s?.addRange(r);
        done(!!document.execCommand && document.execCommand("copy"));
      } catch {
        done(false);
      }
    };
    const onClick = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(person.email).then(() => done(true), fallback);
      else fallback();
    };
    btn.addEventListener("click", onClick);
    return () => {
      btn.removeEventListener("click", onClick);
      clearTimeout(t);
    };
  }, []);
  return null;
}
