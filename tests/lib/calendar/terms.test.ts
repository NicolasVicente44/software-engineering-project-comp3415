import { describe, expect, it } from "vitest";
import { getCurrentTerm, getTermDates } from "@/lib/calendar/terms";

// a local date with a 1-based month (us-10)
const day = (year: number, month: number, date: number, hour = 12) =>
  new Date(year, month - 1, date, hour);

const FALL_2026 = { label: "Fall 2026", start: "2026-09-08", end: "2026-12-08", approximate: false, registrationDeadline: "2026-09-21", dropDeadline: "2026-11-06" };
const WINTER_2027 = { label: "Winter 2027", start: "2027-01-04", end: "2027-04-06", approximate: false, registrationDeadline: "2027-01-15", dropDeadline: "2027-03-05" };
const FALL_2027 = { label: "Fall 2027", start: "2027-09-08", end: "2027-12-18", approximate: true, registrationDeadline: "2027-09-21", dropDeadline: "2027-11-06" };

describe("getTermDates", () => {
  it("starts with Winter of next year when today is in November", () => {
    expect(getTermDates(1, day(2026, 11, 16))).toEqual([{ term: 1, ...WINTER_2027 }]);
  });

  it("starts with Fall of the same year when today is in February", () => {
    expect(getTermDates(1, day(2027, 2, 10))).toEqual([{ term: 1, ...FALL_2027 }]);
  });

  it("starts with Fall of the same year when today is in June", () => {
    expect(getTermDates(1, day(2027, 6, 15))[0].label).toBe("Fall 2027");
  });

  it("starts with Winter of the same year before it has started", () => {
    expect(getTermDates(1, day(2027, 1, 3))[0].label).toBe("Winter 2027");
  });

  it("skips a term that starts today", () => {
    expect(getTermDates(1, day(2027, 1, 4))[0].label).toBe("Fall 2027");
    expect(getTermDates(1, day(2027, 9, 8))[0].label).toBe("Winter 2028");
  });

  it("uses the local date late at night", () => {
    expect(getTermDates(1, day(2027, 9, 7, 23))[0].label).toBe("Fall 2027");
  });

  it("alternates Winter and Fall over 4 terms with no summer", () => {
    expect(getTermDates(4, day(2026, 11, 16))).toEqual([
      { term: 1, ...WINTER_2027 },
      { term: 2, ...FALL_2027 },
      { term: 3, label: "Winter 2028", start: "2028-01-05", end: "2028-04-23", approximate: true, registrationDeadline: "2028-01-15", dropDeadline: "2028-03-05", },
      { term: 4, label: "Fall 2028", start: "2028-09-08", end: "2028-12-18", approximate: true, registrationDeadline: "2028-09-21", dropDeadline: "2028-11-06" },
    ]);
  });

  it("returns no terms for a term count of 0", () => {
    expect(getTermDates(0, day(2026, 11, 16))).toEqual([]);
  });
});

describe("official and approximate dates (issue #34)", () => {
  it("uses the official dates for Fall 2026 and Winter 2027", () => {
    expect(getTermDates(2, day(2026, 6, 1))).toEqual([
      { term: 1, ...FALL_2026 },
      { term: 2, ...WINTER_2027 },
    ]);
  });

  it("marks terms before and after the official years as approximate", () => {
    expect(getTermDates(1, day(2025, 12, 1))[0]).toMatchObject({
      label: "Winter 2026",
      start: "2026-01-05",
      approximate: true,
    });
    expect(getTermDates(3, day(2026, 11, 16))[2]).toMatchObject({
      label: "Winter 2028",
      approximate: true,
    });
  });
});

describe("getCurrentTerm (issue #34)", () => {
  it("returns the term under way, including its first day", () => {
    expect(getCurrentTerm(day(2026, 9, 8))).toEqual(FALL_2026);
    expect(getCurrentTerm(day(2026, 11, 29))).toEqual(FALL_2026);
    expect(getCurrentTerm(day(2027, 1, 4))).toEqual(WINTER_2027);
  });

  it("keeps the last term during a break", () => {
    expect(getCurrentTerm(day(2027, 1, 2))).toEqual(FALL_2026);
    expect(getCurrentTerm(day(2027, 6, 15))).toEqual(WINTER_2027);
  });

  it("returns the term before the first planned one", () => {
    expect(getCurrentTerm(day(2026, 9, 7)).label).toBe("Winter 2026");
    expect(getTermDates(1, day(2026, 9, 7))[0].label).toBe("Fall 2026");
  });
});
