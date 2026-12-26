/** Dates and times as people read them, always in the clinic's time zone. */
import { CLINIC_TIME_ZONE } from "./clinicTime";

const locale = (language: string) => (language.startsWith("fr") ? "fr-CA" : "en-US");

export const formatTime = (instant: string, language: string): string =>
  new Intl.DateTimeFormat(locale(language), {
    timeZone: CLINIC_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(instant));

/** Format a YYYY-MM-DD day. The day has no time zone, so it is read and written in UTC. */
export const formatDay = (dayKey: string, language: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(locale(language), { ...options, timeZone: "UTC" }).format(new Date(`${dayKey}T12:00:00Z`));

export const LONG_DAY: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" };
export const SHORT_DAY: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" };

export const formatHour = (hour: number, language: string): string =>
  new Intl.DateTimeFormat(locale(language), { timeZone: "UTC", hour: "numeric" }).format(new Date(Date.UTC(2026, 0, 1, hour)));

/** Weekday first in both languages, such as "Mon 28". */
export const formatWeekday = (dayKey: string, language: string): string =>
  `${formatDay(dayKey, language, { weekday: "short" })} ${Number(dayKey.slice(8))}`;

export const formatDuration = (seconds: number): string => {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/** Write a North American number as (514) 555-0100. Names and other numbers stay as they are. */
export const formatPhone = (text: string): string =>
  text.replace(/^\+?1?(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");

/** Search text and phone numbers, however the number is typed. */
export const matchesSearch = (query: string, texts: (string | null)[]): boolean => {
  const words = query.trim().toLowerCase();
  if (!words) return true;
  const digits = /^[\d\s()+-]+$/.test(words) ? words.replace(/\D/g, "") : "";
  return texts.some((text) => {
    if (!text) return false;
    return text.toLowerCase().includes(words) || (digits.length > 2 && text.replace(/\D/g, "").includes(digits));
  });
};

/** French writes "Dr" without a period. */
export const formatDentist = (name: string, language: string): string =>
  language === "fr" ? name.replace(/^Dr\. /, "Dr ") : name;
