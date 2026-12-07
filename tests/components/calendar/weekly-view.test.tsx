import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { WeeklyView } from "@/components/calendar/weekly-view";
import type { StudentCourse } from "@/lib/planner/saved-plan";

const TERM = { label: "Fall 2026", start: "2026-09-08", end: "2026-12-08", approximate: false, registrationDeadline: "2026-09-21", dropDeadline: "2026-11-06" };

const course = (course_code: string, extra: Partial<StudentCourse> = {}): StudentCourse => ({
    id: `id-${course_code}`,
    course_code,
    course_name: `${course_code} name`,
    credits: 0.5,
    status: "in_progress",
    prerequisites: [],
    ...extra,
});

const classesOn = (day: string) =>
    within(screen.getByRole("list", { name: `${day} classes` }))
        .getAllByRole("listitem")
        .map((item) => item.textContent);

describe("WeeklyView (issue #34)", () => {
    it("shows the current term and its dates", () => {
        render(<WeeklyView term={TERM} courses={[]} />);

        expect(screen.getByText("This term · Fall 2026")).toBeInTheDocument();
        expect(screen.getByText("Sep 8, 2026 – Dec 8, 2026")).toBeInTheDocument();
        expect(screen.queryByText("approx.")).not.toBeInTheDocument();
    });

    it("marks approximate term dates", () => {
        render(<WeeklyView term={{ ...TERM, approximate: true }} courses={[]} />);

        expect(screen.getByText("approx.")).toBeInTheDocument();
    });

    it("puts each class under its days, earliest first", () => {
        render(
            <WeeklyView
                term={TERM}
                courses={[
                    course("COMP-3415", { class_days: ["MON", "WED"], class_start: "13:00:00", class_end: "14:30:00" }),
                    course("COMP-2477", { class_days: ["MON"], class_start: "09:00:00", class_end: "10:00:00" }),
                ]}
            />,
        );

        expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
            "Monday", "Tuesday", "Wednesday", "Thursday", "Friday",
        ]);
        expect(classesOn("Monday")).toEqual([
            "COMP-2477COMP-2477 name9:00 AM – 10:00 AM",
            "COMP-3415COMP-3415 name1:00 PM – 2:30 PM",
        ]);
        expect(classesOn("Wednesday")).toEqual(["COMP-3415COMP-3415 name1:00 PM – 2:30 PM"]);
        expect(screen.queryByRole("list", { name: "Tuesday classes" })).not.toBeInTheDocument();
        expect(screen.getAllByText("No classes")).toHaveLength(3);
        expect(screen.queryByText("No class time set")).not.toBeInTheDocument();
    });

    it("shows noon and midnight hours as 12", () => {
        render(
            <WeeklyView
                term={TERM}
                courses={[course("COMP-3415", { class_days: ["FRI"], class_start: "00:30", class_end: "12:15" })]}
            />,
        );

        expect(screen.getByText("12:30 AM – 12:15 PM")).toBeInTheDocument();
    });

    it("lists courses without days or times with a link to edit them", () => {
        render(
            <WeeklyView
                term={TERM}
                courses={[
                    course("COMP-3411"),
                    // days alone are not enough for the week (issue #34)
                    course("COMP-3473", { class_days: ["TUE"], class_start: null, class_end: null }),
                ]}
            />,
        );

        const list = screen.getByRole("list", { name: "No class time set" });
        expect(within(list).getAllByRole("listitem")).toHaveLength(2);
        expect(within(list).getByRole("link", { name: "Edit COMP-3411" })).toHaveAttribute(
            "href",
            "/courses/id-COMP-3411/edit",
        );
        expect(within(list).getByRole("link", { name: "Edit COMP-3473" })).toBeInTheDocument();
        expect(screen.queryByText("Monday")).not.toBeInTheDocument();
    });

    it("shows an empty state when nothing is in progress", () => {
        render(<WeeklyView term={TERM} courses={[]} />);

        expect(screen.getByText(/No courses in progress/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Courses" })).toHaveAttribute("href", "/courses");
        expect(screen.queryByText("Monday")).not.toBeInTheDocument();
    });
});
