import type { ClassDay, Course } from "@/types/course";

// weekdays a class can be on, with their .ics codes (issue #34)
export const CLASS_DAYS: { value: ClassDay; label: string; name: string; ics: string }[] = [
    { value: "MON", label: "Mon", name: "Monday", ics: "MO" },
    { value: "TUE", label: "Tue", name: "Tuesday", ics: "TU" },
    { value: "WED", label: "Wed", name: "Wednesday", ics: "WE" },
    { value: "THU", label: "Thu", name: "Thursday", ics: "TH" },
    { value: "FRI", label: "Fri", name: "Friday", ics: "FR" },
];

type ClassTimes = Pick<Course, "class_days" | "class_start" | "class_end">;

export type Scheduled<T> = T & {
    class_days: ClassDay[];
    class_start: string;
    class_end: string;
};

export function hasClassTimes<T extends ClassTimes>(course: T): course is Scheduled<T> {
    return Boolean(course.class_days?.length && course.class_start && course.class_end);
}

// the database returns "10:00:00", the form and views use "10:00"
export const toHourMinute = (time: string) => time.slice(0, 5);
