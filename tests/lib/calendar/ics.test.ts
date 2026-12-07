import { describe, expect, it } from "vitest";
import { buildIcs, type CalendarTerm } from "@/lib/calendar/ics";
import type { ClassDay } from "@/types/course";

const NOW = new Date(Date.UTC(2026, 10, 16, 9, 5, 7));

const WINTER: CalendarTerm = {
  term: 1,
  label: "Winter 2027",
  start: "2027-01-05",
  end: "2027-04-23",
  approximate: true,
  courses: ["COMP-2477", "COMP-3415"],
  registrationDeadline: "2027-01-15", 
  dropDeadline: "2027-03-05"
};

const FALL: CalendarTerm = {
  term: 2,
  label: "Fall 2027",
  start: "2027-09-08",
  end: "2027-12-18",
  approximate: true,
  courses: ["COMP-4411"],
  registrationDeadline: "2027-09-21", 
  dropDeadline: "2027-11-06"
};

// the lines of the one VEVENT with this summary (us-10)
const eventWith = (ics: string, summary: string) =>
  ics
    .split("BEGIN:VEVENT")
    .slice(1)
    .map((block) => block.split("\r\n"))
    .find((lines) => lines.includes(`SUMMARY:${summary}`))!;

describe("buildIcs", () => {
  it("ends every line with CRLF", () => {
    const ics = buildIcs([WINTER, FALL], NOW);

    expect(ics.endsWith("\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("wraps the events in a VCALENDAR with the required properties", () => {
    const lines = buildIcs([WINTER], NOW).split("\r\n");

    expect(lines.slice(0, 4)).toEqual([
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//GradPath//Plan Export//EN",
      "CALSCALE:GREGORIAN",
    ]);
    expect(lines.at(-2)).toBe("END:VCALENDAR");
  });

  it("has a start and end event per term and one event per course", () => {
    const ics = buildIcs([WINTER, FALL], NOW);

    // 2 terms x 2 dates + 3 courses (us-10)
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(7);
    expect(ics.match(/END:VEVENT/g)).toHaveLength(7);
  });

  it("adds all-day term start and end events with an exclusive DTEND", () => {
    const ics = buildIcs([WINTER], NOW);

    expect(eventWith(ics, "Winter 2027 starts")).toEqual(
      expect.arrayContaining([
        "DTSTART;VALUE=DATE:20270105",
        "DTEND;VALUE=DATE:20270106",
      ]),
    );
    expect(eventWith(ics, "Winter 2027 ends")).toEqual(
      expect.arrayContaining([
        "DTSTART;VALUE=DATE:20270423",
        "DTEND;VALUE=DATE:20270424",
      ]),
    );
  });

  it("adds a course event spanning the whole term", () => {
    const course = eventWith(buildIcs([WINTER], NOW), "COMP-3415");

    expect(course).toEqual(
      expect.arrayContaining([
        "DTSTART;VALUE=DATE:20270105",
        "DTEND;VALUE=DATE:20270424",
        "DESCRIPTION:Term 1 · Winter 2027",
      ]),
    );
  });

  it("rolls DTEND over into the next month and year", () => {
    const ics = buildIcs(
      [
        { ...WINTER, end: "2027-04-30", courses: [] },
        { ...FALL, end: "2027-12-31", courses: [] },
      ],
      NOW,
    );

    expect(eventWith(ics, "Winter 2027 ends")).toContain("DTEND;VALUE=DATE:20270501");
    expect(eventWith(ics, "Fall 2027 ends")).toContain("DTEND;VALUE=DATE:20280101");
  });

  it("gives every event a stable UID and a UTC DTSTAMP", () => {
    const ics = buildIcs([WINTER, FALL], NOW);
    const uids = ics.match(/^UID:.*$/gm)!;

    expect(eventWith(ics, "COMP-3415")).toContain("UID:comp-3415@gradpath");
    expect(eventWith(ics, "Winter 2027 starts")).toContain("UID:winter-2027-start@gradpath");
    expect(new Set(uids).size).toBe(7);
    expect(ics.match(/^DTSTAMP:20261116T090507Z$/gm)).toHaveLength(7);
    // the same plan exported later keeps the same uids (us-10)
    expect(buildIcs([WINTER, FALL], new Date()).match(/^UID:.*$/gm)).toEqual(uids);
  });

  it("escapes backslashes, commas, semicolons and newlines in text", () => {
    const ics = buildIcs(
      [{ ...WINTER, label: "Winter, 2027; a\\b\nc", courses: [] }],
      NOW,
    );

    expect(ics).toContain("SUMMARY:Winter\\, 2027\\; a\\\\b\\nc starts\r\n");
  });

  it("returns a valid calendar with no events for an empty plan", () => {
    expect(buildIcs([], NOW)).toBe(
      "BEGIN:VCALENDAR\r\n" +
        "VERSION:2.0\r\n" +
        "PRODID:-//GradPath//Plan Export//EN\r\n" +
        "CALSCALE:GREGORIAN\r\n" +
        "END:VCALENDAR\r\n",
    );
  });
});

describe("buildIcs weekly classes (issue #34)", () => {
  // Sep 8, 2026 is a Tuesday
  const TERM = { label: "Fall 2026", start: "2026-09-08", end: "2026-12-08", approximate: false, registrationDeadline: "2026-09-21", dropDeadline: "2026-11-06", };

  const classCourse = (class_days: ClassDay[], course_code = "COMP-3415") => ({
    course_code,
    course_name: "Software Engineering",
    class_days,
    class_start: "10:00:00",
    class_end: "11:30:00",
  });

  const build = (...courses: ReturnType<typeof classCourse>[]) =>
    buildIcs([], NOW, { term: TERM, courses });

  it("adds a weekly recurring event with local start and end times", () => {
    expect(eventWith(build(classCourse(["TUE", "THU"])), "COMP-3415 class")).toEqual(
      expect.arrayContaining([
        "UID:comp-3415-class@gradpath",
        "DTSTAMP:20261116T090507Z",
        "DTSTART:20260908T100000",
        "DTEND:20260908T113000",
        "RRULE:FREQ=WEEKLY;BYDAY=TU,TH;UNTIL=20261208T235959",
        "DESCRIPTION:Software Engineering · Fall 2026",
      ]),
    );
  });

  it("lists BYDAY in week order", () => {
    expect(build(classCourse(["FRI", "MON", "WED"]))).toContain("BYDAY=MO,WE,FR;");
  });

  it.each([
    [["MON"], "20260914"],
    [["WED"], "20260909"],
    [["MON", "FRI"], "20260911"],
  ] as [ClassDay[], string][])("starts a %s class on its first day in the term", (days, date) => {
    expect(build(classCourse(days))).toContain(`DTSTART:${date}T100000\r\n`);
  });

  it("repeats until the end of the given term", () => {
    const ics = buildIcs([], NOW, {
      term: { label: "Winter 2027", start: "2027-01-04", end: "2027-04-06", approximate: false, registrationDeadline: "2027-01-15", dropDeadline: "2027-03-05" },
      courses: [classCourse(["MON"])],
    });

    expect(ics).toContain("DTSTART:20270104T100000\r\n");
    expect(ics).toContain("UNTIL=20270406T235959\r\n");
  });

  it("keeps the term events and gives each class its own stable UID", () => {
    const schedule = { term: TERM, courses: [classCourse(["MON"]), classCourse(["TUE"], "COMP-2477")] };
    const ics = buildIcs([WINTER], NOW, schedule);
    const uids = ics.match(/^UID:.*$/gm)!;

    // 2 term dates + 2 planned courses + 2 classes
    expect(uids).toHaveLength(6);
    expect(new Set(uids).size).toBe(6);
    expect(uids).toEqual(expect.arrayContaining(["UID:comp-3415@gradpath", "UID:comp-3415-class@gradpath"]));
    expect(buildIcs([WINTER], new Date(), schedule).match(/^UID:.*$/gm)).toEqual(uids);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("adds no recurring events without class courses", () => {
    expect(build()).not.toContain("RRULE");
    expect(buildIcs([WINTER], NOW)).not.toContain("RRULE");
  });
});
