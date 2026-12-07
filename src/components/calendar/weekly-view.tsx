import Link from "next/link";
import { TermDateRange } from "@/components/calendar/term-date-range";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Term } from "@/lib/calendar/terms";
import { CLASS_DAYS, hasClassTimes, toHourMinute } from "@/lib/courses/class-times";
import type { StudentCourse } from "@/lib/planner/saved-plan";

type WeeklyViewProps = {
    term: Term;
    // the in-progress courses only
    courses: StudentCourse[];
};

// "13:30:00" -> "1:30 PM"
const formatTime = (time: string) => {
    const [hours, minutes] = toHourMinute(time).split(":");
    return `${Number(hours) % 12 || 12}:${minutes} ${Number(hours) < 12 ? "AM" : "PM"}`;
};

// this term's classes as one column per weekday (issue #34)
export function WeeklyView({ term, courses }: WeeklyViewProps) {
    const scheduled = courses
        .filter(hasClassTimes)
        .sort((a, b) => a.class_start.localeCompare(b.class_start));
    const unscheduled = courses.filter((course) => !hasClassTimes(course));

    return (
        <section aria-label="This term">
            <Card>
                <CardHeader>
                    <CardTitle>{`This term · ${term.label}`}</CardTitle>
                    <TermDateRange start={term.start} end={term.end} approximate={term.approximate} registrationDeadline={term.registrationDeadline} dropDeadline={term.dropDeadline} />
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    {courses.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No courses in progress. Mark a course as in progress on the{" "}
                            <Link href="/courses" className="font-medium text-foreground underline underline-offset-4">
                                Courses
                            </Link>{" "}
                            page.
                        </p>
                    )}

                    {scheduled.length > 0 && (
                        <div className="grid gap-3 md:grid-cols-5">
                            {CLASS_DAYS.map((day) => {
                                const classes = scheduled.filter((course) => course.class_days.includes(day.value));

                                return (
                                    <div key={day.value} className="flex min-w-0 flex-col gap-2">
                                        <h3 className="border-b pb-1 text-xs font-medium text-muted-foreground uppercase">
                                            {day.name}
                                        </h3>
                                        {classes.length === 0 ? (
                                            <p className="text-xs text-muted-foreground">No classes</p>
                                        ) : (
                                            <ul aria-label={`${day.name} classes`} className="flex flex-col gap-2">
                                                {classes.map((course) => (
                                                    <li key={course.id} className="rounded-lg border bg-muted/30 px-3 py-2">
                                                        <p className="font-medium">{course.course_code}</p>
                                                        <p className="truncate text-xs text-muted-foreground">{course.course_name}</p>
                                                        <p className="mt-1 text-xs tabular-nums">
                                                            {`${formatTime(course.class_start)} – ${formatTime(course.class_end)}`}
                                                        </p>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {unscheduled.length > 0 && (
                        <div className="flex flex-col gap-2">
                            <h3 className="text-sm font-medium">No class time set</h3>
                            <ul aria-label="No class time set" className="flex flex-col gap-1">
                                {unscheduled.map((course) => (
                                    <li key={course.id} className="flex flex-wrap items-center gap-x-2">
                                        <span className="font-medium">{course.course_code}</span>
                                        <span className="text-muted-foreground">{course.course_name}</span>
                                        <Link
                                            href={`/courses/${course.id}/edit`}
                                            aria-label={`Edit ${course.course_code}`}
                                            className="font-medium underline underline-offset-4"
                                        >
                                            Edit
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </CardContent>
            </Card>
        </section>
    );
}
