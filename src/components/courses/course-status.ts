import type { Course } from "@/types/course";

export type CourseStatus = Course["status"];

// label and colours for each course status, shared by the courses page
export const COURSE_STATUS: Record<CourseStatus, { label: string; badge: string; dot: string }> = {
  in_progress: {
    label: "In Progress",
    badge: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  completed: {
    label: "Completed",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  failed: {
    label: "Failed",
    badge: "bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
  dropped: {
    label: "Dropped",
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
};

export const STATUS_ORDER: CourseStatus[] = ["in_progress", "completed", "failed", "dropped"];

export function statusLabel(status: string) {
  return COURSE_STATUS[status as CourseStatus]?.label ?? status;
}
