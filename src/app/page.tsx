import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, GraduationCap, Route } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Track your courses",
    description: "Keep every course, its credits, status and prerequisites in one place.",
  },
  {
    icon: Route,
    title: "Get a term-by-term plan",
    description: "Courses are placed after their prerequisites and within your credit limit.",
  },
  {
    icon: CalendarDays,
    title: "Take it to your calendar",
    description: "See term dates for your plan and export them as an .ics file.",
  },
];

// public landing page shown before signing in
export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* soft backdrop: faint grid fading out from the top */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_top,black_20%,transparent_70%)] bg-size-[40px_40px] opacity-60"
      />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-4" aria-hidden />
          </span>
          Grad Path
        </Link>
        <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Sign in
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-12 px-4 py-12 text-center sm:px-6 sm:py-16">
        <div className="flex max-w-2xl flex-col items-center gap-5">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Plan your path to graduation
          </h1>
          <p className="max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
            Add your courses and Grad Path works out what to take each term, what still
            needs a retake, and how close you are to finishing.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/signup" className={buttonVariants({ size: "lg", className: "px-4" })}>
              Get started
              <ArrowRight data-icon="inline-end" aria-hidden />
            </Link>
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg", className: "px-4" })}>
              Sign in
            </Link>
          </div>
        </div>

        <ul className="grid w-full gap-4 text-left sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="rounded-xl border bg-card/80 p-5 backdrop-blur-sm">
              <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-muted">
                <feature.icon className="size-4" aria-hidden />
              </span>
              <h2 className="font-medium">{feature.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
