export type ClassDay = "MON" | "TUE" | "WED" | "THU" | "FRI";

export type Course = {
    id: string;
    user_id: string;
    course_name: string;
    course_code: string;
    credits: number;
    status: "completed" | "in_progress" | "dropped" | "failed";
    prerequisites?: string[];
    class_days?: ClassDay[] | null;
    class_start?: string | null;
    class_end?: string | null;
    created_at: string;
};