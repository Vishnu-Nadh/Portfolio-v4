import { makeCanvas } from "../core/gl";
import { GradientField, gradColors } from "./GradientField";

// The menu sheet's gradient (reference initMenu's GradientField): made when the sheet opens, released once it has
// shut, so its WebGL context lives only while the menu is visible. Usable once `ready` resolves true. Loaded lazily by MenuController.

export { gradColors };

export function menuGradient(sheet: HTMLElement): GradientField | null {
  const cv = makeCanvas({ "data-menu-grad": "" });
  const bg = sheet.querySelector(".mn-bg");
  if (bg) bg.after(cv);
  else sheet.prepend(cv);
  const G = new GradientField(cv, false);
  if (!G.gl) {
    G.dispose();
    cv.remove();
    return null;
  }
  return G;
}
