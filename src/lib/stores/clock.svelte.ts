/**
 * One shared clock for the dock and the phone status bar, always on
 * Romanian time (where Cezar lives), whatever the visitor's own time zone.
 */
export const TIME_ZONE = 'Europe/Bucharest';

export const clock = $state({ now: new Date() });

let timer: ReturnType<typeof setInterval> | null = null;
let users = 0;

/** Starts ticking while at least one component uses the clock. Returns a stop function. */
export function useClock(): () => void {
  users += 1;
  if (!timer) {
    clock.now = new Date();
    timer = setInterval(() => { clock.now = new Date(); }, 1000);
  }
  return () => {
    users -= 1;
    if (users === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const timeFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit'
});

const dateFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

/** "8:51 AM" */
export function formatTime(date: Date): string {
  return timeFmt.format(date);
}

/** "8:51", the way a phone's status bar shows it. */
export function formatShortTime(date: Date): string {
  return timeFmt
    .formatToParts(date)
    .filter((part) => part.type !== 'dayPeriod')
    .map((part) => part.value)
    .join('')
    .trim();
}

/** "Dec 14, 2026" */
export function formatDate(date: Date): string {
  return dateFmt.format(date);
}
