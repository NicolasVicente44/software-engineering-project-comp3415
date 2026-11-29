import type { Term, TermDates } from "@/lib/calendar/terms";
import { CLASS_DAYS, toHourMinute, type Scheduled } from "@/lib/courses/class-times";
import { normalizeCourseCode } from "@/lib/prerequisites/check";

export type CalendarTerm = TermDates & { courses: string[] };

// the current term and its courses that have class times (issue #34)
export type ClassSchedule = {
  term: Term;
  courses: Scheduled<{ course_code: string; course_name: string | null }>[];
};

// "2027-01-05" -> "20270105" (us-10)
const toIcsDate = (date: string) => date.replaceAll("-", "");

// a YYYY-MM-DD date moved forward, in utc so the day never shifts
const addDays = (date: string, days: number) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

// all-day DTEND is exclusive, so it is the day after the last day (us-10)
const dayAfter = (date: string) => toIcsDate(addDays(date, 1));

// local time with no zone: "2026-09-08", "10:00:00" -> "20260908T100000"
const toIcsDateTime = (date: string, time: string) =>
  `${toIcsDate(date)}T${toHourMinute(time).replace(":", "")}00`;

// UTC timestamp as YYYYMMDDTHHMMSSZ (us-10)
const toIcsTimestamp = (now: Date) =>
  now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const escapeText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

const toUidPart = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

type AllDayEvent = {
  uid: string;
  start: string;
  end: string;
  summary: string;
  description?: string;
};

const eventLines = (event: AllDayEvent, stamp: string) => [
  "BEGIN:VEVENT",
  `UID:${event.uid}@gradpath`,
  `DTSTAMP:${stamp}`,
  `DTSTART;VALUE=DATE:${toIcsDate(event.start)}`,
  `DTEND;VALUE=DATE:${dayAfter(event.end)}`,
  `SUMMARY:${escapeText(event.summary)}`,
  ...(event.description ? [`DESCRIPTION:${escapeText(event.description)}`] : []),
  "TRANSP:TRANSPARENT",
  "END:VEVENT",
];

// one weekly event per course, until the term ends (issue #34)
function classLines({ term, courses }: ClassSchedule, stamp: string) {
  return courses.flatMap((course) => {
    // CLASS_DAYS runs Monday to Friday, which getUTCDay numbers 1 to 5
    const days = CLASS_DAYS.map((day, i) => ({ ...day, weekday: i + 1 })).filter((day) =>
      course.class_days.includes(day.value),
    );
    if (days.length === 0) return [];

    // DTSTART has to be the first day the class actually meets
    let first = term.start;
    while (!days.some((day) => day.weekday === new Date(first).getUTCDay())) {
      first = addDays(first, 1);
    }

    const code = normalizeCourseCode(course.course_code);
    const description = [course.course_name, term.label].filter(Boolean).join(" · ");

    return [
      "BEGIN:VEVENT",
      `UID:${toUidPart(code)}-class@gradpath`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsDateTime(first, course.class_start)}`,
      `DTEND:${toIcsDateTime(first, course.class_end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${days.map((day) => day.ics).join(",")};UNTIL=${toIcsDate(term.end)}T235959`,
      `SUMMARY:${escapeText(`${code} class`)}`,
      `DESCRIPTION:${escapeText(description)}`,
      "END:VEVENT",
    ];
  });
}

// the planned terms and courses as an .ics calendar file (us-10)
export function buildIcs(
  terms: CalendarTerm[],
  now: Date = new Date(),
  schedule?: ClassSchedule,
): string {
  const stamp = toIcsTimestamp(now);
  const events: AllDayEvent[] = [];

  for (const term of terms) {
    const termUid = toUidPart(term.label);
    events.push(
      { uid: `${termUid}-start`, start: term.start, end: term.start, summary: `${term.label} starts` },
      { uid: `${termUid}-end`, start: term.end, end: term.end, summary: `${term.label} ends` },
    );

    // uid is per course so a re-imported file updates a course that moved terms (us-10)
    for (const code of term.courses) {
      events.push({
        uid: toUidPart(code),
        start: term.start,
        end: term.end,
        summary: code,
        description: `Term ${term.term} · ${term.label}`,
      });
    }
  }

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GradPath//Plan Export//EN",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((event) => eventLines(event, stamp)),
    ...(schedule ? classLines(schedule, stamp) : []),
    "END:VCALENDAR",
  ];

  return lines.map((line) => `${line}\r\n`).join("");
}
