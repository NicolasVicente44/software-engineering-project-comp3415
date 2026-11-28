"use client"
import type { Course } from "@/types/course";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button"
import { CourseDeleteButton } from "@/components/courses/course-delete-button";
import { COURSE_STATUS, statusLabel } from "@/components/courses/course-status";
import { useActionState } from "react";
import { deleteCourse, type CourseActionState } from "@/lib/courses/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type CourseCardProps = {
    course: Course;
};

// compact course tile: code + status, name, prerequisites, credits and actions
export function CourseCard({course}: CourseCardProps) {
    const initialState: CourseActionState = {};

    const [state, formAction, pending] = useActionState(
        async (previousState: CourseActionState, formData: FormData) => {
            void previousState;
            const confirmed = formData.get("confirmed") === "true";
            return await deleteCourse(course.id, confirmed);
        },
        initialState
    );

    const status = COURSE_STATUS[course.status];
    const prerequisites = course.prerequisites ?? [];

    return (
        <Card className="h-full gap-3">
            <CardHeader className="gap-2">
                <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium tracking-wide text-muted-foreground">
                        {course.course_code}
                    </span>
                    <span
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
                            status?.badge ?? "bg-muted text-muted-foreground"
                        )}
                    >
                        <span aria-hidden className={cn("size-1.5 rounded-full", status?.dot ?? "bg-muted-foreground")} />
                        <span className="sr-only">Status: </span>
                        {statusLabel(course.status)}
                    </span>
                </div>
                <CardTitle className="line-clamp-2 text-base leading-snug">{course.course_name}</CardTitle>
            </CardHeader>

            <CardContent className="flex-1">
                {prerequisites.length > 0 ? ( // shows prereqs now on card if the course has them
                    <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-xs text-muted-foreground">Requires</span>
                        {prerequisites.map((code) => (
                            <span key={code} className="rounded-md border px-1.5 py-0.5 font-mono text-[0.7rem]">
                                {code}
                            </span>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground">No prerequisites</p>
                )}
            </CardContent>

            <CardFooter className="flex items-center justify-between gap-2 border-t bg-muted/30 py-3!">
                <span className="text-sm tabular-nums">
                    <span className="font-semibold">{course.credits}</span>{" "}
                    <span className="text-muted-foreground">{Number(course.credits) === 1 ? "credit" : "credits"}</span>
                </span>

                <div className="flex items-center gap-1">
                    <Link
                        href={`/courses/${course.id}/edit`}
                        aria-label="Edit Course"
                        className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                        <Pencil data-icon="inline-start" aria-hidden />
                        Edit
                    </Link>

                    <CourseDeleteButton courseId={course.id} courseName={course.course_name} formAction={formAction} pending={pending}/>
                </div>
            </CardFooter>

            {state.error && (
                <Alert variant="destructive" className="mx-4 mb-3 border-0 bg-transparent p-0">
                    <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
        </Card>
    )
}
