import { CourseForm } from "@/components/courses/course-form";
import { PageContainer } from "@/components/layout/page-header";
import { updateCourse } from "@/lib/courses/actions";
import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

type EditCourseProps = {params: Promise<{ id: string }>;};

export default async function EditCourse({ params }: EditCourseProps) {
    const { id } = await params;
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login"); 
    }

    const { data: course, error } = await supabase
        .from("student_courses")
        .select("id, course_name, course_code, credits, status, prerequisites, class_days, class_start, class_end")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

    if (error || !course) {
        notFound();
    }

    return (
        <PageContainer>
                <Card>
                    <CardHeader>
                        <CardTitle>Update Course</CardTitle>
                        <CardDescription>
                            Update an existing course on your profile.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <CourseForm
                            action={updateCourse}
                            course={course}
                        />
                    </CardContent>
                </Card>
        </PageContainer>
    );
}