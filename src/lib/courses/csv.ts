import type { Course } from "@/types/course";

const prereqFormatting = (prerequisites?: string[] | null) => prerequisites && prerequisites.length > 0 ? prerequisites?.join(" & ") : "None";

const STATUS_LIST: Record<Course["status"], string> = {
    completed: "Completed",
    in_progress: "In Progress",
    dropped: "Dropped",
    failed: "Failed",
}
type ColumnType = string | number | null;

const COLUMNS: { header: string; value: (course: Course) => ColumnType}[] = [
    { header: "Course Name", value: (course) => course.course_name },
    { header: "Course Code", value: (course) => course.course_code },
    { header: "Credits", value: (course) => course.credits },
    { header: "Status", value: (course) => STATUS_LIST[course.status]},
    { header: "Prerequisites", value: (course) => prereqFormatting(course.prerequisites) },
];

function escapeTextFields(value: ColumnType): string {
    let text = String(value ?? "");

    // prevents spreadsheet injection
    if (typeof value === "string" && /^\s*[=+\-@\t\r\n]/.test(text)) {
        text = "'" + text;
    }

    // wrap the fields in quotes if they contain commas, quotes, linebreaks, as well as escaping any quotes
    if(/[",\n\r]/.test(text)) {
        return  `"${text.replace(/"/g, '""')}"`;
    }

    return text;
}

// builds the CSV content for the export route
export function buildCsv(courses: Course[]): string {
    const columnHeaders = COLUMNS.map((column) => column.header).join(",");

    // nested loop that outputs each course and its corresponding values
    const rows = courses.map((course) =>
        COLUMNS.map((column) => escapeTextFields(column.value(course))).join(",")
    );

    return [columnHeaders, ...rows].join("\r\n");
}