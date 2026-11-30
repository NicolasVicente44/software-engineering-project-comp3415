"use client";
import { useActionState, useState } from "react";
import type { CourseActionState } from "@/lib/courses/actions";

import { CLASS_DAYS, toHourMinute } from "@/lib/courses/class-times";
import type { ClassDay } from "@/types/course";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Alert, AlertDescription} from "@/components/ui/alert";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Course = {
    id: string;
    course_name: string;
    course_code: string;
    credits: number;
    status: "completed" | "in_progress" | "dropped" | "failed";
    prerequisites?: string[];
    class_days?: ClassDay[] | null;
    class_start?: string | null;
    class_end?: string | null;
};

type CourseFormProps = {
    action: (previousState: CourseActionState,
        formData: FormData
    ) => Promise<CourseActionState>;
    course?: Course;
};

const statusItems = [
    { value: "completed", label: "Completed" },
    { value: "in_progress", label: "In Progress" },
    { value: "dropped", label: "Dropped" },
    { value: "failed", label: "Failed" },
];

export function CourseForm({ action, course  }: CourseFormProps) {
    const initialState: CourseActionState = {};
    const [state, formAction, pending] = useActionState(action, initialState);
    const isEditing = !!course;
    // a submit resets the form but not the ticks on screen, so remount the checkboxes
    const [lastState, setLastState] = useState(state);
    const [results, setResults] = useState(0);
    if (state !== lastState) {
        setLastState(state);
        setResults(results + 1);
    }
    return (
        <form key={state.error ? JSON.stringify(state.values) : "initial"} action={formAction} noValidate className="grid gap-4 md:grid-cols-2">
            {course && (<input type="hidden" name="id" value={course.id} />)}

            <div className="flex flex-col gap-2">
                <Label htmlFor="course_name">Course Name</Label>
                <Input id="course_name" name="course_name" type="text" required placeholder="Software Engineering" defaultValue={state.values?.course_name ?? course?.course_name ?? ""}/>
            </div>
            
            <div className="flex flex-col gap-2">
                <Label htmlFor="course_code">Course Code</Label>
                <Input id="course_code" name="course_code" type="text" required placeholder="COMP-3415" defaultValue={state.values?.course_code ?? course?.course_code ?? ""}/>
            </div>

            <div className="flex flex-col gap-2 md:col-span-2">
                <Label htmlFor="prerequisites">Prerequisites</Label>
                <Input id="prerequisites" name="prerequisites" type="text" placeholder="COMP-2415, COMP-1434" defaultValue={state.values?.prerequisites ?? course?.prerequisites?.join(", ") ?? ""}/>
                <p className="text-xs text-muted-foreground">Please separate course codes with commas. Leave blank if the current course has no prerequisites.</p>
            </div>

            <div className="flex flex-col gap-2">
                <Label htmlFor="credits">Credits</Label>
                <Input id="credits" name="credits" type="number" required placeholder="0.5" min="0" step="0.01" defaultValue={state.values?.credits ?? course?.credits?.toString() ?? ""}/>
            </div>
            
            <div className="flex flex-col gap-2">
                <Label htmlFor="status">Status</Label>
                <Select name="status" required defaultValue={state.values?.status ?? course?.status} items={statusItems}>
                    <SelectTrigger id="status" className="w-full">
                        <SelectValue placeholder="Choose a status"/>
                    </SelectTrigger>

                {/* is based off of enum built in supabase */}
                    <SelectContent> 
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="dropped">Dropped</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <fieldset className="md:col-span-2">
                <legend className="mb-2 text-sm font-medium">Class Times (optional)</legend>
                <div className="flex flex-col gap-3">
                    <div key={results} className="flex flex-wrap gap-4">
                        {CLASS_DAYS.map((day) => (
                            <Label key={day.value} className="font-normal">
                                <Checkbox name="class_days" value={day.value} defaultChecked={course?.class_days?.includes(day.value) ?? false}/>
                                {day.label}
                            </Label>
                        ))}
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="class_start">Start Time</Label>
                            <Input id="class_start" name="class_start" type="time" defaultValue={toHourMinute(course?.class_start ?? "")}/>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="class_end">End Time</Label>
                            <Input id="class_end" name="class_end" type="time" defaultValue={toHourMinute(course?.class_end ?? "")}/>
                        </div>
                    </div>
                    <p className="text-xs text-muted-foreground">Shown on your calendar while the course is in progress.</p>
                </div>
            </fieldset>

            <Button type="submit" disabled={pending} className="w-full md:col-span-2 md:w-auto md:justify-self-start md:px-6"> 
                {pending
                    ? isEditing
                        ? "Updating course..."
                        : "Adding course..."
                    : isEditing
                        ? "Update Course"
                        : "Add Course"
                }
            </Button>

            {state.error && ( // shows error state
                <Alert variant="destructive" className="md:col-span-2">
                    <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
        </form>
    );
}
