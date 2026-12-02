type MonthDay = { month: number; day: number; };

type Season = { 
  name: "Winter" | "Fall"; 
  start: MonthDay; end: MonthDay;
  registrationDeadline: MonthDay;
  dropDeadline: MonthDay;
 };

// fallback dates for terms not in OFFICIAL_DATES (us-10)
const WINTER: Season = {
  name: "Winter",
  start: { month: 1, day: 5 },
  end: { month: 4, day: 23 },
  registrationDeadline: { month: 1, day: 15 },
  dropDeadline: { month: 3, day: 5 },
};
const FALL: Season = {
  name: "Fall",
  start: { month: 9, day: 8 },
  end: { month: 12, day: 18 },
  registrationDeadline: { month: 9, day: 21 },
  dropDeadline: { month: 11, day: 6 },
};

// Lakehead's official class dates by term label, add new years here (issue #34)
const OFFICIAL_DATES: Record<string, { start: string; end: string, registrationDeadline: string; dropDeadline: string; }> = {
  "Fall 2026": { start: "2026-09-08", end: "2026-12-08", registrationDeadline: "2026-09-21", dropDeadline: "2026-11-06" },
  "Winter 2027": { start: "2027-01-04", end: "2027-04-06", registrationDeadline: "2027-01-15", dropDeadline: "2027-03-05" },
};

export type Term = {
  label: string;
  // dates as YYYY-MM-DD (us-10)
  start: string;
  end: string;
  approximate: boolean;
  registrationDeadline: string;
  dropDeadline: string;
};


export type TermDates = Term & { term: number };

const pad = (n: number) => String(n).padStart(2, "0");

const toDateString = (year: number, { month, day }: MonthDay) =>
  `${year}-${pad(month)}-${pad(day)}`;

// terms in order: an even index is Winter, the next odd one is Fall that year
function termAt(index: number): Term {
  const year = Math.floor(index / 2);
  const season = index % 2 === 0 ? WINTER : FALL;
  const label = `${season.name} ${year}`;
  const official = OFFICIAL_DATES[label];

  return {
    label,
    start: official?.start ?? toDateString(year, season.start),
    end: official?.end ?? toDateString(year, season.end),
    approximate: !official,
    registrationDeadline: official?.registrationDeadline ?? toDateString(year, season.registrationDeadline),
    dropDeadline: official?.dropDeadline ?? toDateString(year, season.dropDeadline),
  };
}

// index of the next term not started yet, using the local date (us-10)
function nextTermIndex(today: Date): number {
  const now = toDateString(today.getFullYear(), {
    month: today.getMonth() + 1,
    day: today.getDate(),
  });
  let index = today.getFullYear() * 2;
  while (termAt(index).start <= now) index++;
  return index;
}

// dates for each planned term, from the next term not started yet (us-10)
export function getTermDates(
  termCount: number,
  today: Date = new Date(),
): TermDates[] {
  const first = nextTermIndex(today);
  return Array.from({ length: termCount }, (_, i) => ({
    term: i + 1,
    ...termAt(first + i),
  }));
}

// the term under way, or the last one that started during a break (issue #34)
export function getCurrentTerm(today: Date = new Date()): Term {
  return termAt(nextTermIndex(today) - 1);
}
