"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, Plus, Search, X } from "lucide-react";

import type { Course } from "@/types/course";
import { CourseCard } from "@/components/courses/course-card";
import { COURSE_STATUS, STATUS_ORDER, type CourseStatus } from "@/components/courses/course-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type Filter = "all" | CourseStatus;
type Sort = "code" | "name" | "credits" | "recent";

const SORT_ITEMS: { value: Sort; label: string }[] = [
  { value: "code", label: "Course code" },
  { value: "name", label: "Name" },
  { value: "credits", label: "Credits" },
  { value: "recent", label: "Recently added" },
];

const round = (value: number) => Number(value.toFixed(2));

const sorters: Record<Sort, (a: Course, b: Course) => number> = {
  code: (a, b) => a.course_code.localeCompare(b.course_code),
  name: (a, b) => a.course_name.localeCompare(b.course_name),
  credits: (a, b) => Number(b.credits) - Number(a.credits),
  recent: (a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""),
};

function StatTile({ label, value, hint, dot }: { label: string; value: number | string; hint?: string; dot?: string }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {dot && <span aria-hidden className={cn("size-1.5 rounded-full", dot)} />}
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// summary, search, status filter and sort on top of the course grid
export function CourseBrowser({ courses }: { courses: Course[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("code");

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { all: courses.length, in_progress: 0, completed: 0, failed: 0, dropped: 0 };
    for (const course of courses) result[course.status] = (result[course.status] ?? 0) + 1;
    return result;
  }, [courses]);

  const creditsDone = round(
    courses.filter((course) => course.status === "completed").reduce((sum, course) => sum + Number(course.credits ?? 0), 0)
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return courses
      .filter((course) => filter === "all" || course.status === filter)
      .filter(
        (course) =>
          !needle ||
          course.course_code.toLowerCase().includes(needle) ||
          course.course_name.toLowerCase().includes(needle)
      )
      .sort(sorters[sort]);
  }, [courses, filter, query, sort]);

  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-16 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
          <BookOpen className="size-5 text-muted-foreground" aria-hidden />
        </div>
        <h2 className="text-lg font-semibold">No courses yet</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Add the courses you have taken or are taking. Your plan is built from them.
        </p>
        <Link href="/courses/add" className={buttonVariants({ className: "mt-5" })}>
          <Plus data-icon="inline-start" aria-hidden />
          Add your first course
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total courses" value={courses.length} />
        <StatTile label="Credits completed" value={creditsDone} dot={COURSE_STATUS.completed.dot} />
        <StatTile label="In progress" value={counts.in_progress} dot={COURSE_STATUS.in_progress.dot} />
        <StatTile
          label="To retake"
          value={counts.failed + counts.dropped}
          hint={`${counts.failed} failed · ${counts.dropped} dropped`}
          dot={COURSE_STATUS.failed.dot}
        />
      </dl>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by code or name"
              aria-label="Search courses"
              className="pl-8"
            />
          </div>
          <Select value={sort} onValueChange={(value) => setSort((value as Sort) ?? "code")} items={SORT_ITEMS}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Sort courses">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* scrolls sideways on narrow screens instead of wrapping */}
        <div className="-mx-4 overflow-x-auto overflow-y-hidden px-4 py-1 sm:mx-0 sm:px-0">
          <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
            <TabsList aria-label="Filter by status">
              <TabsTrigger value="all" className="px-2.5">
                All <span className="text-xs text-muted-foreground tabular-nums">{counts.all}</span>
              </TabsTrigger>
              {STATUS_ORDER.map((status) => (
                <TabsTrigger key={status} value={status} className="px-2.5">
                  <span aria-hidden className={cn("size-1.5 rounded-full", COURSE_STATUS[status].dot)} />
                  {COURSE_STATUS[status].label}
                  <span className="text-xs text-muted-foreground tabular-nums">{counts[status]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No courses match your filters.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            <X data-icon="inline-start" aria-hidden />
            Clear filters
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Courses">
          {visible.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
