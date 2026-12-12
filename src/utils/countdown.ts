export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  targetYear: number;
}

/**
 * Compute countdown to the next Christmas Day (Dec 25, 00:00 local time).
 * If `now` is currently Dec 25, returns `isToday: true` with zeroes.
 */
export function getChristmasCountdown(now: Date): CountdownParts {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  if (month === 11 && day === 25) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isToday: true, targetYear: year };
  }

  const targetYear = month === 11 && day > 25 ? year + 1 : year;
  const target = new Date(targetYear, 11, 25, 0, 0, 0, 0);
  return splitDuration(target.getTime() - now.getTime(), targetYear);
}

/**
 * Compute countdown to the next New Year's Day (Jan 1, 00:00 local time).
 * If `now` is currently Jan 1, returns `isToday: true` with zeroes.
 */
export function getNewYearCountdown(now: Date): CountdownParts {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  if (month === 0 && day === 1) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isToday: true, targetYear: year };
  }

  const targetYear = year + 1;
  const target = new Date(targetYear, 0, 1, 0, 0, 0, 0);
  return splitDuration(target.getTime() - now.getTime(), targetYear);
}

export function splitDuration(diffMs: number, targetYear: number): CountdownParts {
  const clamped = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return { days, hours, minutes, seconds, isToday: clamped === 0, targetYear };
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}
