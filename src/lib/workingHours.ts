/** When each dentist works. The rules match the voice agent, so both offer the same times. */

export interface Shift {
  doctorId: string;
  /** 0 is Sunday. */
  weekday: number;
  /** Minutes after midnight, in clinic time. */
  start: number;
  end: number;
  /** First and last day this shift applies, as YYYY-MM-DD. */
  from: string | null;
  until: string | null;
}

export interface WorkingHours {
  shifts: Shift[];
  /** Any exception, even for part of a day, blocks the whole day. */
  daysOff: { doctorId: string; day: string }[];
}

/** Read "13:30:00" as minutes after midnight. */
export const toMinutes = (clock: string): number => {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Shifts on one day. Empty means a day off; null means no hours were ever saved for this dentist. */
export const shiftsOn = (hours: WorkingHours, doctorId: string, day: string): Shift[] | null => {
  const shifts = hours.shifts.filter((shift) => shift.doctorId === doctorId);
  if (shifts.length === 0) return null;
  if (hours.daysOff.some((off) => off.doctorId === doctorId && off.day === day)) return [];

  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return shifts.filter((shift) =>
    shift.weekday === weekday && (!shift.from || day >= shift.from) && (!shift.until || day <= shift.until));
};

/** True when a visit of this length starts and ends inside one shift. */
export const fitsShift = (shifts: Shift[], start: number, durationMinutes: number): boolean =>
  shifts.some((shift) => start >= shift.start && start + durationMinutes <= shift.end);
