import { describe, expect, it } from "vitest";
import { fitsShift, shiftsOn, toMinutes, type WorkingHours } from "./workingHours";

const MONDAY = "2026-12-28";
const morning = { doctorId: "chen", weekday: 1, start: toMinutes("08:00:00"), end: toMinutes("12:00:00"), from: null, until: null };
const hours = (changes: Partial<WorkingHours> = {}): WorkingHours => ({ shifts: [morning], daysOff: [], ...changes });

describe("shiftsOn", () => {
  it("finds the shift for the weekday", () => {
    expect(shiftsOn(hours(), "chen", MONDAY)).toEqual([morning]);
    expect(shiftsOn(hours(), "chen", "2026-12-29")).toEqual([]);
  });

  it("tells a dentist without saved hours apart from a day off", () => {
    expect(shiftsOn(hours(), "smith", MONDAY)).toBeNull();
    expect(shiftsOn(hours({ daysOff: [{ doctorId: "chen", day: MONDAY }] }), "chen", MONDAY)).toEqual([]);
  });

  it("ignores a shift outside its dates", () => {
    expect(shiftsOn(hours({ shifts: [{ ...morning, until: "2026-12-27" }] }), "chen", MONDAY)).toEqual([]);
    expect(shiftsOn(hours({ shifts: [{ ...morning, from: MONDAY }] }), "chen", MONDAY)).toHaveLength(1);
  });
});

describe("fitsShift", () => {
  it("needs the whole visit inside one shift", () => {
    expect(fitsShift([morning], toMinutes("11:30"), 30)).toBe(true);
    expect(fitsShift([morning], toMinutes("11:30"), 45)).toBe(false);
    expect(fitsShift([morning], toMinutes("07:30"), 30)).toBe(false);
  });
});
