/** VN monogram in a deep-teal tile with the coral square full stop. Colours come from chrome.css (theme-aware). */
export default function Logo() {
  return (
    <a href="#top" className="vn-lk vn-logo" aria-label="Vishnu Nadh, home">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="vn-logo-c">
            <rect x="3" y="9" width="26" height="14" />
          </clipPath>
        </defs>
        <rect className="lg-bg" width="32" height="32" />
        <path className="lg-fg" clipPath="url(#vn-logo-c)" d="M6.2 8L11.1 24L16 8L24.6 24V8M16 8V24" fill="none" strokeWidth="2.6" strokeMiterlimit="10" />
        <rect className="lg-dot" x="26" y="20" width="3" height="3" />
      </svg>
    </a>
  );
}
