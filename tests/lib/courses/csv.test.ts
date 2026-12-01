import { describe, it, expect } from "vitest";
import { buildCsv } from "@/lib/courses/csv";
import type { Course } from "@/types/course";

const makeCourse = (): Course => ({
    id: "course-123",
    user_id: "user-123",
    course_name: "Software Engineering",
    course_code: "COMP-3415",
    credits: 0.5,
    status: "completed",
    prerequisites: [],
    created_at: "2026-12-01T00:00:00Z",
});

describe("CSV generation (US-08 Revised)", () => {
    it("AC4: generates the correct column headers", () => {
        const csv = buildCsv([]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites"
        );
    });

    it("AC4: generates a CSV row with the course values", () => {
        const course = makeCourse();
        const csv = buildCsv([course]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            "Software Engineering,COMP-3415,0.5,Completed,None"
        );
    });

    it("AC2: generates rows for multiple courses", () => {
        const course1 = makeCourse();
        const course2 = makeCourse();

        course2.course_name = "Computer Architecture"
        course2.course_code = "COMP-2000"

        const csv = buildCsv([course1,course2]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            "Software Engineering,COMP-3415,0.5,Completed,None\r\n" +
            "Computer Architecture,COMP-2000,0.5,Completed,None"
        );
    });

    it("AC2: formats multiple prerequisites with the & symbol", () => {
        const course = makeCourse();
        course.prerequisites = ["COMP-1000", "COMP-2000"]
        const csv = buildCsv([course]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            "Software Engineering,COMP-3415,0.5,Completed,COMP-1000 & COMP-2000"
        );
    });

    it("AC2: shows None when prerequisites are undefined", () => {
        const course = makeCourse();
        course.prerequisites = undefined;
        const csv = buildCsv([course]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            "Software Engineering,COMP-3415,0.5,Completed,None"
        );
    });

    it.each([
        ["completed", "Completed"],
        ["in_progress", "In Progress"],
        ["dropped", "Dropped"],
        ["failed", "Failed"],
    ] as const)("AC2: formats the %s status in a readable way", (status, expectedStatus) => {
        const course = makeCourse();
        course.status = status;

        const csv = buildCsv([course]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            `Software Engineering,COMP-3415,0.5,${expectedStatus},None`
        );
    });

    it.each([
        ["Math, math, and more Math", '"Math, math, and more Math"'],
        ['Introduction to "Assembly"', '"Introduction to ""Assembly"""'],
        ["Computer\nArchitecture", '"Computer\nArchitecture"'],
    ])("AC4: correctly formats special characters in %s", (name, expectedName) => {
        const course = makeCourse();
        course.course_name = name;

        const csv = buildCsv([course]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            `${expectedName},COMP-3415,0.5,Completed,None`
        );
    });

    it("helps stop spreadsheet formula injection by adding a apostophe before the formula", () => {
        const course = makeCourse();
        course.course_name = "=1+1";

        const csv = buildCsv([course]);

        expect(csv).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            "'=1+1,COMP-3415,0.5,Completed,None"
        );
    });
});