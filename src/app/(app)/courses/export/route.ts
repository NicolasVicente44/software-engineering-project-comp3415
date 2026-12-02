import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildCsv } from "@/lib/courses/csv";

export async function GET() {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { data: courses, error } = await supabase
        .from("student_courses")
        .select("*")
        .eq("user_id", user.id);

    if (error) {
        console.error("Failed to load courses for CSV export: ", error);
        return new NextResponse("Unable to load your courses", { status: 500 });
    }

    // grabs the student name for file naming convention
    const { data: settings } = await supabase
        .from("student_settings")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();

    // makes student name file safe
    const studentName= (settings?.full_name ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g,"-")
        .replace(/^-+|-+$/g, "") || "student";

    return new NextResponse(buildCsv(courses ?? []), {
        headers:  {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="gradpath-${studentName}-courses.csv"`,
        }
    })
}

