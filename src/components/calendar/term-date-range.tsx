import { CalendarDays } from "lucide-react";
import { CardDescription } from "@/components/ui/card";
import type { Term } from "@/lib/calendar/terms";

// "2027-01-05" -> "Jan 5, 2027" in utc so the day never shifts (us-10)
const formatDate = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        year: "numeric",
    });

export function TermDateRange({ start, end, approximate }: Omit<Term, "label">) {
    return (
        <CardDescription className="flex flex-wrap items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden />
            <span>{`${formatDate(start)} – ${formatDate(end)}`}</span>
            {approximate && <span>approx.</span>}
        </CardDescription>
    );
}
