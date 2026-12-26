import { describe, expect, it } from "vitest";
import { addDaysToKey, clinicDayKey, clinicHour, clinicSlotToDate, formatClinicSlot } from "./clinicTime";

describe("clinic time", () => {
  it("shows a stored UTC time in clinic time, in winter and in summer", () => {
    expect(formatClinicSlot("2026-12-28T15:00:00+00:00")).toBe("2026-12-28 10:00 AM");
    expect(formatClinicSlot("2026-07-06T14:00:00+00:00")).toBe("2026-07-06 10:00 AM");
  });

  it("keeps an evening visit on its own day", () => {
    expect(clinicDayKey("2026-12-29T01:00:00Z")).toBe("2026-12-28");
    expect(clinicHour("2026-12-29T01:00:00Z")).toBe(20);
  });

  it("saves noon and midnight correctly", () => {
    expect(clinicSlotToDate("2026-12-28", "12:00 PM").toISOString()).toBe("2026-12-28T17:00:00.000Z");
    expect(clinicSlotToDate("2026-12-28", "12:00 AM").toISOString()).toBe("2026-12-28T05:00:00.000Z");
  });

  // Clocks change on March 14 and November 7, 2027
  it.each(["2026-12-28", "2027-03-13", "2027-03-14", "2027-03-15", "2027-11-07", "2027-11-08"])(
    "reads back the same slot it saved on %s",
    (day) => {
      for (const slot of ["08:00 AM", "12:30 PM", "05:30 PM"]) {
        expect(formatClinicSlot(clinicSlotToDate(day, slot).toISOString())).toBe(`${day} ${slot}`);
      }
    },
  );

  it("moves days across months and years", () => {
    expect(addDaysToKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToKey("2028-03-01", -1)).toBe("2028-02-29");
  });
});
