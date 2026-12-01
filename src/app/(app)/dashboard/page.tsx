import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, CalendarDays, Route } from "lucide-react";

import { PageContainer } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DEFAULT_COURSE_CREDITS } from "@/lib/planner/generate-plan";
import { createClient } from "@/lib/supabase/server";

const QUICK_LINKS = [
  { href: "/courses", title: "Courses", description: "Add, edit and track the status of your courses.", icon: BookOpen },
  { href: "/plan", title: "My Plan", description: "See every term left and how courses connect.", icon: Route },
  { href: "/calendar", title: "Calendar", description: "Term dates for your plan, ready to export.", icon: CalendarDays },
];

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // name and degree goal from the student's profile (us-11)
  const { data: settings } = await supabase
    .from("student_settings")
    .select("full_name, credits_to_graduate")
    .eq("user_id", user.id)
    .maybeSingle();

  const creditsToGraduate =
    settings?.credits_to_graduate == null
      ? null
      : Number(settings.credits_to_graduate);

  let creditsCompleted: number | null = null;

  if (creditsToGraduate != null) {
    const { data: completed } = await supabase
      .from("student_courses")
      .select("credits")
      .eq("user_id", user.id)
      .eq("status", "completed");

    if (completed) {
      creditsCompleted = Number(
        completed
          .reduce(
            (sum, course) =>
              sum + Number(course.credits ?? DEFAULT_COURSE_CREDITS),
            0,
          )
          .toFixed(2),
      );
    }
  }

  const percent =
    creditsToGraduate != null && creditsCompleted != null
      ? Math.min(100, Math.round((creditsCompleted / creditsToGraduate) * 100))
      : null;

  return (
    <PageContainer>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {settings?.full_name ? `Welcome, ${settings.full_name}` : "Dashboard"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as <strong className="font-medium text-foreground">{user.email}</strong>
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Progress to graduation</CardTitle>
          <CardDescription>
            Completed credits out of the credits you need to graduate.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          {percent != null ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <p>
                  <strong>{creditsCompleted}</strong> of{" "}
                  <strong>{creditsToGraduate}</strong> credits completed ({percent}%)
                </p>
                <span className="text-3xl font-semibold tabular-nums" aria-hidden>
                  {percent}%
                </span>
              </div>
              <Progress value={percent} aria-label="Progress to graduation" />
            </div>
          ) : (
            <p className="text-muted-foreground">
              Set the credits you need to graduate in your{" "}
              <Link href="/profile" className="font-medium text-foreground underline-offset-4 hover:underline">
                Profile
              </Link>{" "}
              to see your progress.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-label={`Go to ${link.title}`}
            className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className="h-full transition-colors group-hover:bg-muted/50">
              <CardHeader>
                <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                  <link.icon className="size-4" />
                </div>
                <CardTitle className="flex items-center justify-between gap-2">
                  {link.title}
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </CardTitle>
                <CardDescription>{link.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </PageContainer>
  );
}
