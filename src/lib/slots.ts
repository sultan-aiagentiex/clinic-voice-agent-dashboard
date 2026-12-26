/** Half-hour calendar slots, written like "02:30 PM". */
export const slotLabel = (hour: number, minute: number): string =>
  `${String(hour % 12 || 12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;

export const slotHour = (slot: string): number => {
  const [clock, meridian] = slot.split(" ");
  return (Number(clock.split(":")[0]) % 12) + (meridian === "PM" ? 12 : 0);
};

/** Minutes after midnight. */
export const slotMinutes = (slot: string): number => slotHour(slot) * 60 + Number(slot.slice(3, 5));

/** Slots from `firstHour` up to, but not including, `endHour`. */
export const slotsBetween = (firstHour: number, endHour: number): string[] =>
  Array.from({ length: endHour - firstHour }, (_, i) => firstHour + i).flatMap((hour) => [slotLabel(hour, 0), slotLabel(hour, 30)]);

export const OPENING_HOUR = 8;
export const CLOSING_HOUR = 18;
