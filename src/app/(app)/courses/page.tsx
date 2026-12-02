import Link from "next/link"
import { redirect } from "next/navigation";
import { Plus, Download } from "lucide-react";
import { CourseBrowser } from "@/components/courses/course-browser";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button"
import type { Course } from "@/types/course";

import {
    Alert,
    AlertDescription
} from "@/components/ui/alert";

import { createClient } from "@/lib/supabase/server";

export default async function CoursesView({
    searchParams,
}: {
    searchParams: Promise<{ added?: string }>;
}) {
    const { added } = await searchParams;
    // only trust a valid course code from the url
    const addedCourseCode = added && /^[A-Za-z]{4}-\d{4}$/.test(added) ? added : null;
    const supabase = await createClient();

    const {data: {user}, } = await supabase.auth.getUser(); // assigning to logged in user

    if (!user) {
        redirect("/login");
    }

    const {data: courses, error} = await supabase.from("student_courses")
    .select("*")
    .eq("user_id", user.id); // all courses for this specific user

    if (error) {
        console.error("Failed to load courses: ", error)
    }

    return (
        <PageContainer>
            <PageHeader
                title="My Courses"
                description="Everything you have taken or are taking. Your plan is built from these."
                actions={
                    <>
                    <a href="/courses/export" className={buttonVariants({ variant: "outline" })} title="Export your course list to share with your advisor">
                        <Download data-icon="inline-start" aria-hidden />
                        Export CSV
                    </a>
                    
                    <Link href="/courses/add" className={buttonVariants()}>
                        <Plus data-icon="inline-start" aria-hidden />
                        Add Course
                    </Link>
                    </>
                }
            />

            {addedCourseCode && ( // success message after adding a course
                <Alert>
                    <AlertDescription>
                        {addedCourseCode} was added to your courses.
                    </AlertDescription>
                </Alert>
            )}

            {error ? ( // error alert message
                <Alert variant="destructive">
                    <AlertDescription>
                        Unable to load your courses. Please try again.
                    </AlertDescription>
                </Alert>
            ) : (
                <CourseBrowser courses={(courses ?? []) as Course[]} />
            )}
        </PageContainer>
    );
}
