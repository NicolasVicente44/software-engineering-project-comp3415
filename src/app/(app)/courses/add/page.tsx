import { CourseForm } from "@/components/courses/course-form"
import { PageContainer } from "@/components/layout/page-header";
import { createCourse} from "@/lib/courses/actions"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AddCourse() {
    return (
        <PageContainer>
                <Card>
                    <CardHeader>
                        <CardTitle>Add a Course</CardTitle>
                        <CardDescription>Add a course to help build your GradPath</CardDescription>
                    </CardHeader>

                    <CardContent>
                        <CourseForm action={createCourse}/>
                    </CardContent>
                </Card>
        </PageContainer>
    );
}