// Live Bengaluru clock (hh:mm, Asia/Kolkata), shared by every <Clock>; ticks every 15s as on the canvas.
import { person } from "@/content/site";

function fmt(): string {
  try {
    return new Date().toLocaleTimeString("en-GB", { timeZone: person.timeZone, hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

let value = "";
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

export function subscribeClock(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    value = fmt();
    timer = setInterval(() => {
      const v = fmt();
      if (v !== value) {
        value = v;
        listeners.forEach((l) => l());
      }
    }, 15000);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export const getClock = () => value || (value = fmt());
export const getServerClock = () => "";
