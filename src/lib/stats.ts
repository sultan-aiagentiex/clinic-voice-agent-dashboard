/** Numbers for the charts, counted from the calls and appointments in the database. */
import { addDaysToKey, clinicDayKey } from "./clinicTime";
import type { Call } from "@/types";

export const countBy = <T>(items: T[], getKey: (item: T) => string): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = getKey(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
};

/** Every day from `from` to `to`, including both, as YYYY-MM-DD. */
export const dayRange = (from: string, to: string): string[] => {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDaysToKey(day, 1)) days.push(day);
  return days;
};

export const callsBetween = (calls: Call[], from: string, to: string): Call[] =>
  calls.filter((call) => {
    const day = clinicDayKey(call.startedAt);
    return day >= from && day <= to;
  });
