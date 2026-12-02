import { describe, expect, it, vi } from "vitest";

const { createClient } = vi.hoisted(() => ({
    createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
    createClient,
}));

import { GET } from "@/app/(app)/courses/export/route";

const mockSupabase = (
    courses: { data: unknown; error: unknown },
    settings: { data: unknown; error: unknown } = { data: null, error: null },
    user: { id: string } | null = { id: "user-1234" },
) => {
    const eq = vi.fn().mockResolvedValue(courses);
    const select = vi.fn().mockReturnValue({ eq });

    const maybeSingle = vi.fn().mockResolvedValue(settings);
    const settingsEq = vi.fn().mockReturnValue({ maybeSingle });
    const settingsSelect = vi.fn().mockReturnValue({ eq: settingsEq });

    const from = vi.fn((table: string) =>
        table === "student_settings" ? { select: settingsSelect } : { select },
    );

    createClient.mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
        from,
    });

    return { from, eq, settingsSelect, settingsEq };
};

describe("GET /courses/export (US-08 Revised)", () => {
    it("returns 401 when there is no user", async () => {
        const { from } = mockSupabase(
            { data: [], error: null },
            undefined,
            null
        );

        const response = await GET();

        expect(response.status).toBe(401);
        expect(from).not.toHaveBeenCalled();
    });

    it("returns 500 when courses cannot be loaded", async () => {
        mockSupabase({
            data: null,
            error: { message: "Error in database" },
        });

        const response = await GET();

        expect(response.status).toBe(500);
        expect(await response.text()).toBe("Unable to load your courses");
    });

    it("AC1, AC2: returns a CSV download with the correct course data", async () => {
        mockSupabase(
            {
                data: [
                    {
                        course_name: "Software Engineering",
                        course_code: "COMP-3415",
                        credits: 0.5,
                        status: "completed",
                        prerequisites: [],
                    },
                ],
                error: null,
            },
            {
                data: { full_name: "Alex Morgan" },
                error: null,
            }
        );

        const response = await GET();

        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
        expect(response.headers.get("content-disposition")).toBe(
            'attachment; filename="gradpath-alex-morgan-courses.csv"'
        );

        expect(await response.text()).toBe(
            "Course Name,Course Code,Credits,Status,Prerequisites\r\n" +
            "Software Engineering,COMP-3415,0.5,Completed,None"
        );
    });

    it("AC3: gets only the logged-in student's course records", async () => {
        const { from, eq } = mockSupabase({
            data: [],
            error: null,
        });

        const response = await GET();

        expect(response.status).toBe(200);
        expect(from).toHaveBeenCalledWith("student_courses");
        expect(eq).toHaveBeenCalledWith("user_id", "user-1234");
    });

    it("uses a default filename when the student's name is unavailable", async () => {
        mockSupabase({
            data: [],
            error: null,
        });

        const response = await GET();

        expect(response.status).toBe(200);
        expect(response.headers.get("content-disposition")).toBe(
            'attachment; filename="gradpath-student-courses.csv"'
        );
    });
});

