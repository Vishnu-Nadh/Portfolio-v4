import localFont from "next/font/local";

// Neue Montreal (300, 400, 500) for everything; Roxborough CF (400) for the accent letters.
// Self-hosted with size-adjusted fallbacks (next/font) so swapping in the real face does not shift layout.
export const neueMontreal = localFont({
  src: [
    { path: "../../public/fonts/NeueMontreal-Light.otf", weight: "300", style: "normal" },
    { path: "../../public/fonts/NeueMontreal-Regular.otf", weight: "400", style: "normal" },
    { path: "../../public/fonts/NeueMontreal-Medium.otf", weight: "500", style: "normal" },
  ],
  display: "swap",
  variable: "--font-neue",
  adjustFontFallback: "Arial",
});

export const roxborough = localFont({
  src: [{ path: "../../public/fonts/RoxboroughCF-Regular.ttf", weight: "400", style: "normal" }],
  display: "swap",
  variable: "--font-rox",
  adjustFontFallback: "Times New Roman",
});
