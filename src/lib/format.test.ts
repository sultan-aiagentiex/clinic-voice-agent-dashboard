import { describe, expect, it } from "vitest";
import { formatDentist, formatDuration, formatPhone, matchesSearch } from "./format";
import { slotHour, slotLabel, slotMinutes, slotsBetween } from "./slots";

describe("formatting", () => {
  it("writes phone numbers and leaves other text alone", () => {
    expect(formatPhone("+15145550100")).toBe("(514) 555-0100");
    expect(formatPhone("Marie Tremblay")).toBe("Marie Tremblay");
  });

  it("writes call lengths", () => {
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(59.6)).toBe("1:00");
  });

  it("writes the dentist's title in each language", () => {
    expect(formatDentist("Dr. Chen", "fr")).toBe("Dr Chen");
    expect(formatDentist("Dr. Chen", "en")).toBe("Dr. Chen");
  });
});

describe("matchesSearch", () => {
  it("finds a phone number however it is typed", () => {
    expect(matchesSearch("514-555", ["+15145550100"])).toBe(true);
    expect(matchesSearch("(514) 555 0199", ["+15145550100"])).toBe(false);
  });

  it("finds names in any case, and everything when empty", () => {
    expect(matchesSearch("TREMB", [null, "Marie Tremblay"])).toBe(true);
    expect(matchesSearch("  ", ["anything"])).toBe(true);
  });
});

describe("calendar slots", () => {
  it("handles noon and midnight", () => {
    expect([slotLabel(0, 0), slotLabel(12, 30)]).toEqual(["12:00 AM", "12:30 PM"]);
    expect([slotHour("12:00 AM"), slotHour("12:30 PM"), slotMinutes("01:30 PM")]).toEqual([0, 12, 810]);
  });

  it("stops before closing time", () => {
    expect(slotsBetween(16, 18)).toEqual(["04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM"]);
  });
});
