"use client";

import { useHeaderTheme } from "@/motion/useHeaderTheme";

/** Client island for the header: theme and hide-on-scroll. Renders nothing. */
export default function HeaderController() {
  useHeaderTheme();
  return null;
}
