import Link from "next/link";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { TermDateRange } from "@/components/calendar/term-date-range";
import { WeeklyView } from "@/components/calendar/weekly-view";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { getCurrentTerm, getTermDates } from "@/lib/calendar/terms";
import { loadPlanData } from "@/lib/planner/saved-plan";
import { normalizeCourseCode } from "@/lib/prerequisites/check";
import { createClient } from "@/lib/supabase/server";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export default async function CalendarView() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login");
    }

    const { courses, coursesError, settingsError, savedPlan } = await loadPlanData(supabase, user.id);

    if (coursesError) {
        console.error("Failed to load courses for calendar: ", coursesError);
    }
    if (settingsError) {
        console.error("Failed to load saved plan for calendar: ", settingsError);
    }

    const loadFailed = Boolean(coursesError || settingsError);
    const plan = loadFailed ? null : savedPlan;

    // dates are matched by term number so they line up with my plan (us-10)
    const savedTerms = plan?.terms ?? [];
    const dates = getTermDates(Math.max(0, ...savedTerms.map((term) => term.term)));
    const terms = savedTerms.map((term) => ({ ...dates[term.term - 1], courses: term.courses }));
    const nameOf = new Map(
        (courses ?? []).map((course) => [normalizeCourseCode(course.course_code), course.course_name])
    );

    return (
        <PageContainer>
            <PageHeader
                title="My Calendar"
                description="This term's classes and your saved plan by term."
                actions={
                    terms.length > 0 && (
                        <a href="/calendar/export" download className={buttonVariants()}>
                            <Download data-icon="inline-start" aria-hidden />
                            Export (.ics)
                        </a>
                    )
                }
            />

            {loadFailed && (
                <Alert variant="destructive">
                    <AlertDescription>
                        Unable to load your plan. Please try again.
                    </AlertDescription>
                </Alert>
            )}

            {!loadFailed && (
                <WeeklyView
                    term={getCurrentTerm()}
                    courses={courses.filter((course) => course.status === "in_progress")}
                />
            )}

            {!loadFailed && !plan && (
                <Alert role="status">
                    <AlertDescription>
                        <p>
                            You don&apos;t have a plan yet. Generate one on the{" "}
                            <Link href="/plan" className="font-medium text-foreground underline underline-offset-4">
                                My Plan
                            </Link>{" "}
                            page.
                        </p>
                    </AlertDescription>
                </Alert>
            )}

            {plan && plan.terms.length === 0 && plan.unschedulable.length === 0 && (
                <Alert role="status">
                    <AlertDescription>
                        No courses to show. Add courses as failed or dropped on the Courses page.
                    </AlertDescription>
                </Alert>
            )}

            {plan && plan.unschedulable.length > 0 && (
                <Alert variant="destructive">
                    <AlertDescription>
                        Could not place: {plan.unschedulable.join(", ")}. Check for circular prerequisites.
                    </AlertDescription>
                </Alert>
            )}

            {terms.length > 0 && (
                // vertical timeline, one stop per term
                <ol aria-label="Plan by term" className="relative flex flex-col gap-4 border-l pl-5 sm:pl-8">
                    {terms.map((term) => (
                        <li key={term.term} className="relative">
                            <span
                                aria-hidden
                                className="absolute top-5 -left-[calc(1.25rem+5.5px)] size-2.5 rounded-full bg-primary ring-4 ring-background sm:-left-[calc(2rem+5.5px)]"
                            />
                            <Card>
                                <CardHeader>
                                    <CardTitle>{`${term.label} · Term ${term.term}`}</CardTitle>
                                    <TermDateRange start={term.start} end={term.end} approximate={term.approximate} registrationDeadline={term.registrationDeadline} dropDeadline={term.dropDeadline} />
                                </CardHeader>
                                <CardContent>
                                    {term.courses.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">No courses this term.</p>
                                    ) : (
                                        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                                            {term.courses.map((code) => (
                                                <li key={code} className="min-w-0 rounded-lg border bg-muted/30 px-3 py-2">
                                                    <p className="font-medium">{code}</p>
                                                    {nameOf.get(code) && (
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {nameOf.get(code)}
                                                        </p>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                        </li>
                    ))}
                </ol>
            )}
        </PageContainer>
    );
}
