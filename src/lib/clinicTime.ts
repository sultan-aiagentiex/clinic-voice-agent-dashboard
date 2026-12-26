/**
 * Appointment times are stored in UTC and shown in the clinic's time zone,
 * the same zone the voice agent uses, whatever the browser's own zone is.
 */
import { format } from "date-fns";

export const CLINIC_TIME_ZONE = "America/Toronto";

const SLOT_MS = 30 * 60 * 1000;

const clinicFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CLINIC_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const clinicParts = (ms: number): Record<string, string> =>
  Object.fromEntries(clinicFormatter.formatToParts(ms).map(({ type, value }) => [type, value]));

/** Difference between clinic wall-clock time and UTC at a given instant. */
const clinicOffsetMs = (ms: number): number => {
  const p = clinicParts(ms);
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 60000) * 60000;
};

/** Calendar day in the clinic's time zone, as YYYY-MM-DD. */
export const clinicDayKey = (instant: string | number | Date): string => {
  const p = clinicParts(new Date(instant).getTime());
  return `${p.year}-${p.month}-${p.day}`;
};

/** Hour of the day in the clinic's time zone, from 0 to 23. */
export const clinicHour = (instant: string): number => +clinicParts(new Date(instant).getTime()).hour;

/** Move a YYYY-MM-DD day forward or back. */
export const addDaysToKey = (dayKey: string, days: number): string => {
  const [year, month, day] = dayKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

/** Calendar day as YYYY-MM-DD. Unlike toISOString(), it never shifts to the next day in the evening. */
export const toDateKey = (date: Date): string => format(date, "yyyy-MM-dd");

/** Format an instant as "YYYY-MM-DD hh:mm AM", rounded to the nearest 30-minute calendar slot. */
export const formatClinicSlot = (isoDateTime: string): string => {
  const ms = Math.round(new Date(isoDateTime).getTime() / SLOT_MS) * SLOT_MS;
  const p = clinicParts(ms);
  const hours = +p.hour;
  const displayHours = String(hours % 12 || 12).padStart(2, "0");
  return `${p.year}-${p.month}-${p.day} ${displayHours}:${p.minute} ${hours >= 12 ? "PM" : "AM"}`;
};

/** Convert a clinic day and slot, such as "2026-12-29" and "02:30 PM", to an instant. */
export const clinicSlotToDate = (dateKey: string, time: string): Date => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [clock, meridian] = time.split(" ");
  const [hours, minutes] = clock.split(":").map(Number);
  const wallClock = Date.UTC(year, month - 1, day, (hours % 12) + (meridian === "PM" ? 12 : 0), minutes);
  // The second pass uses the offset at the result, which matters on clock-change days.
  const firstGuess = wallClock - clinicOffsetMs(wallClock);
  return new Date(wallClock - clinicOffsetMs(firstGuess));
};
