import { describe, it, expect } from "vitest";
import { buildDeadlineReminders } from "@/lib/notifications/upcoming-deadlines";
import type { StudentCourse } from "@/lib/planner/saved-plan";

const testCourses: StudentCourse[] = [
  {
    course_code: "MATH-1100",
    course_name: "Calculus",
    credits: 0.5,
    status: "Not Started",
    prerequisites: [],
  },
  {
    course_code: "COMP-1410",
    course_name: "Computer Science",
    credits: 0.5,
    status: "Not Started",
    prerequisites: [],
  },
];

describe("buildDeadlineReminders", () => {
  it("returns a registration reminder seven days before registration", () => {
    const reminders = buildDeadlineReminders(testCourses, new Date("2026-09-14T12:00:00Z"));

    expect(reminders).toHaveLength(1);
    expect(reminders[0].type).toBe("registration");
    expect(reminders[0].termName).toBe("Fall 2026");
    expect(reminders[0].date).toBe("2026-09-21");
  });

  it("returns a drop reminder seven days before the drop deadline", () => {
    const reminders = buildDeadlineReminders(testCourses, new Date("2026-10-30T12:00:00Z"));

    expect(reminders).toHaveLength(1);
    expect(reminders[0].type).toBe("drop");
    expect(reminders[0].termName).toBe("Fall 2026");
    expect(reminders[0].date).toBe("2026-11-06");
  });

  it("includes all supplied courses in the reminder", () => {
    const reminders = buildDeadlineReminders(testCourses, new Date("2026-09-14T12:00:00Z"));

    expect(reminders[0].courses.map((course) => course.course_code)).toEqual(["MATH-1100", "COMP-1410"]);
  });

  it("returns no reminders when there are no courses", () => {
    const reminders = buildDeadlineReminders([], new Date("2026-09-14T12:00:00Z"));

    expect(reminders).toHaveLength(0);
  });

  it("returns no reminders when the deadline is not exactly seven days away", () => {
    const reminders = buildDeadlineReminders(testCourses, new Date("2026-09-15T12:00:00Z"));

    expect(reminders).toHaveLength(0);
  });

  it("uses Winter 2027 deadlines when Winter 2027 is current", () => {
    const reminders = buildDeadlineReminders(testCourses, new Date("2027-01-08T12:00:00Z"));

    expect(reminders).toHaveLength(1);
    expect(reminders[0].termName).toBe("Winter 2027");
    expect(reminders[0].type).toBe("registration");
    expect(reminders[0].date).toBe("2027-01-15");
  });
});
