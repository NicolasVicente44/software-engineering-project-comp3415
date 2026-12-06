import type { StudentCourse } from "@/lib/planner/saved-plan";
import { getCurrentTerm } from "@/lib/calendar/terms";

export type StudentDeadlineReminder = {
  termName: string;
  type: "registration" | "drop";
  date: string;
  courses: StudentCourse[];
};

function isSevenDaysAway(deadlineDate: string, today: Date): boolean {
  const todayUTC = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  const [year, month, day] = deadlineDate.split("-").map(Number);
  const deadlineUTC = Date.UTC(year, month - 1, day);
  const daysUntil = (deadlineUTC - todayUTC) / 86400000;
  return daysUntil === 7;
}

export function buildDeadlineReminders(courses: StudentCourse[], today: Date = new Date()): StudentDeadlineReminder[] {
  const currentTerm = getCurrentTerm(today);

  // 2. Check whether there are any courses for this term.
  if (courses.length === 0) return [];

  const reminders: StudentDeadlineReminder[] = [];

  if (isSevenDaysAway(currentTerm.registrationDeadline, today)) {
    reminders.push({
      termName: currentTerm.label,
      type: "registration",
      date: currentTerm.registrationDeadline,
      courses,
    });
  }

  if (isSevenDaysAway(currentTerm.dropDeadline, today)) {
    reminders.push({
      termName: currentTerm.label,
      type: "drop",
      date: currentTerm.dropDeadline,
      courses,
    });
  }

  return reminders;
}
