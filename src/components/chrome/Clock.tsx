"use client";

import { useSyncExternalStore } from "react";
import { getClock, getServerClock, subscribeClock } from "./clockStore";

/** Live Bengaluru time (hh:mm). Empty in the static HTML; filled on the client. */
export default function Clock() {
  const t = useSyncExternalStore(subscribeClock, getClock, getServerClock);
  return <span className="vn-tnum">{t}</span>;
}
