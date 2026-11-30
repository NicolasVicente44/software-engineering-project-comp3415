import { describe, expect, it, vi } from "vitest";
import { createCourse, deleteCourse, updateCourse} from "@/lib/courses/actions";

const { createClient, redirect } = vi.hoisted(() => ({
    createClient: vi.fn(),
    redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
    createClient,
}));

vi.mock("next/navigation", () => ({
    redirect,
}));

const { recalculateSavedPlan } = vi.hoisted(() => ({
    recalculateSavedPlan: vi.fn(),
}));

vi.mock("@/lib/planner/saved-plan", () => ({
    recalculateSavedPlan,
}));

const expectedValues = (formData: FormData) => {
    const status = formData.get("status");

    return {
        course_name: formData.get("course_name") as string ?? "",
        course_code: formData.get("course_code") as string ?? "",
        credits: formData.get("credits") as string ?? "",
        prerequisites: formData.get("prerequisites") as string ?? "",
        status:
            status === "completed" ||
            status === "in_progress" ||
            status === "dropped" ||
            status === "failed"
                ? status
                : undefined,
        class_days: formData.getAll("class_days"),
        class_start: formData.get("class_start") as string ?? "",
        class_end: formData.get("class_end") as string ?? "",
    };
};

describe("createCourse", () => {
    it("error is returned when the user is not signed in", async () => {
        
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: null
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const formData = new FormData();
        const result = await createCourse({}, formData);
        expect(result).toEqual({
            error: "You must be signed in to add a course."
        });
    });

    it("valid information is given by logged in user and course is created", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const insert = vi.fn().mockResolvedValue({
            error: null
        });

        const eq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });

        const from = vi.fn().mockReturnValue({
            select,
            insert,
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-4312");
        formData.set("credits", "1");
        formData.set("status", "completed");
        formData.set("prerequisites", "");

        await createCourse({}, formData);

        expect(insert).toHaveBeenCalledWith({
            user_id: "user-1234",
            course_name: "Software Engineering",
            course_code: "COMP-4312",
            credits: 1,
            status: "completed",
            prerequisites: [],
            class_days: null,
            class_start: null,
            class_end: null
        });

        expect(from).toHaveBeenCalledWith("student_courses");
        expect(redirect).toHaveBeenCalledWith("/courses?added=COMP-4312");
    });

    it("error is returned when course name is empty", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const formData = new FormData();
        formData.set("course_name", "");
        formData.set("course_code", "COMP-4312");
        formData.set("credits", "1");
        formData.set("status", "completed");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Course name can not be empty and must contain at least one letter.", values: expectedValues(formData)
        });
    });

    it("error is returned when course name does not contain at least 1 letter", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const formData = new FormData();
        formData.set("course_name", "123456");
        formData.set("course_code", "COMP-4312");
        formData.set("credits", "1");
        formData.set("status", "completed");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Course name can not be empty and must contain at least one letter.", values: expectedValues(formData)
        });
    });

    it("error is returned when course code is empty", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "");
        formData.set("credits", "1");
        formData.set("status", "completed");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Course code must be in the format ABCD-#### and is required.", values: expectedValues(formData)
        });
    });

    it("error is returned when course code does not fit AAAA-#### regex", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-123");
        formData.set("credits", "1");
        formData.set("status", "completed");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Course code must be in the format ABCD-#### and is required.", values: expectedValues(formData)
        });
    });

    it("error is returned when credit number is invalid", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const eq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-4312");
        formData.set("credits", "-1");
        formData.set("status", "completed");
        formData.set("prerequisites", "");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Number of credits must be a positive number.", values: expectedValues(formData)
        });

        
    });


    it("error is returned when course status is invalid", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const eq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-4312");
        formData.set("credits", "1");
        formData.set("status", "not_a_status");
        formData.set("prerequisites", "");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Status must be completed, in_progress, dropped, or failed.", values: expectedValues(formData)
        });
    });

    
    it("error is returned when database insert has failed", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const insert = vi.fn().mockResolvedValue({
            error: {
                message: "Error in database"
            }
        });

        const eq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });

        const from = vi.fn().mockReturnValue({
            select,
            insert,
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-4312");
        formData.set("credits", "1");
        formData.set("status", "completed");
        formData.set("prerequisites", "");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Unable to add course. Please try again.", values: expectedValues(formData)
        });
    });

    // in-progress COMP-3415 needs COMP-2412 and COMP-2477 (us-03)
    const mockPrereqQuery = () => {
        const eq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });
        const select = vi.fn().mockReturnValue({ eq });
        const insert = vi.fn().mockResolvedValue({ error: null });
        const from = vi.fn().mockReturnValue({ select, insert });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        return { eq, insert, from };
    };

    const inProgressFormData = (status = "in_progress") => {
        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-3415");
        formData.set("credits", "1");
        formData.set("status", status);
        formData.set("prerequisites", "COMP-2412, COMP-2477");
        return formData;
    };

    it("blocks adding a course when prerequisites are missing", async () => {
        const { eq, insert } = mockPrereqQuery();
        eq.mockResolvedValueOnce({
            data: [
                { course_code: "COMP-2412" },
                { course_code: "COMP-2477" }
            ],
            error: null
        });

        eq.mockResolvedValueOnce({
            data: [
                { course_code: "COMP-2412", status: "completed" },
                { course_code: "COMP-2477", status: "in_progress" }
            ],
            error: null
        });

        const result = await createCourse({}, inProgressFormData());

        expect(result).toEqual({
            error: "Missing prerequisites: COMP-2477", values: expectedValues(inProgressFormData())
        });
        expect(insert).not.toHaveBeenCalled();
    });

    it("adds a course when all prerequisites are completed", async () => {
        const { eq, insert, from } = mockPrereqQuery();
        eq.mockResolvedValueOnce({
            data: [
                { course_code: "COMP-2412" },
                { course_code: "COMP-2477" }
            ],
            error: null
        });

        eq.mockResolvedValueOnce({
            data: [
                { course_code: "COMP-2412", status: "completed" },
                { course_code: "COMP-2477", status: "completed" }
            ],
            error: null
        });
        redirect.mockClear();

        await createCourse({}, inProgressFormData());

        expect(insert).toHaveBeenCalledWith({
            user_id: "user-1234",
            course_name: "Software Engineering",
            course_code: "COMP-3415",
            credits: 1,
            status: "in_progress",
            prerequisites: ["COMP-2412", "COMP-2477"],
            class_days: null,
            class_start: null,
            class_end: null
        });

        expect(from).toHaveBeenCalledWith("student_courses");
        expect(redirect).toHaveBeenCalledWith("/courses?added=COMP-3415");
    });

    it("returns an error when the prerequisite check fails", async () => {
        const { eq, insert } = mockPrereqQuery();
        eq.mockResolvedValueOnce({
            data: [
                { course_code: "COMP-2412" },
                { course_code: "COMP-2477" }
            ],
            error: null
        });

        eq.mockResolvedValueOnce({
            data: null,
            error: { message: "db down" }
        });
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

        const result = await createCourse({}, inProgressFormData());
        consoleError.mockRestore();

        expect(result).toEqual({
            error: "Could not check prerequisites.", values: expectedValues(inProgressFormData())
        });
        expect(insert).not.toHaveBeenCalled();
    });

    it("skips the prerequisite check for a completed course", async () => {
        const { eq, insert } = mockPrereqQuery();

        eq.mockResolvedValueOnce({
            data: [
                { course_code: "COMP-2412" },
                { course_code: "COMP-2477" }
            ],
            error: null
        });

        await createCourse({}, inProgressFormData("completed"));

        expect(insert).toHaveBeenCalledWith({
            user_id: "user-1234",
            course_name: "Software Engineering",
            course_code: "COMP-3415",
            credits: 1,
            status: "completed",
            prerequisites: ["COMP-2412", "COMP-2477"],
            class_days: null,
            class_start: null,
            class_end: null
        });
        expect(eq).toHaveBeenCalledTimes(1);
    });

    it("US-09 AC3: rejects a prerequisite that does not already exist in the course list", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const eq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const insert = vi.fn();

        const from = vi.fn().mockReturnValue({
            select,
            insert
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        const formData = new FormData();
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-3145");
        formData.set("credits", "1");
        formData.set("status", "completed");
        formData.set("prerequisites", "COMP-9999");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Prerequisite courses not found: COMP-9999. Please add them first then try again.", values: expectedValues(formData)
        });

        expect(insert).not.toHaveBeenCalled();
    });

    it("US-09 AC2: rejects circular prerequisites when creating a course", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    course_code: "COMP-1000",
                    prerequisites: ["COMP-2000"]
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const insert = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            insert
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        const formData = new FormData();
        formData.set("course_name", "Programming 101");
        formData.set("course_code", "COMP-2000");
        formData.set("credits", "1");
        formData.set("status", "completed");
        formData.set("prerequisites", "COMP-1000");

        const result = await createCourse({}, formData);

        expect(result).toEqual({
            error: "Adding this course with this prerequisite would cause a circular prerequisite.", values: expectedValues(formData)
        });

        expect(insert).not.toHaveBeenCalled();
    });

});

describe("updateCourse", () => {
    const validFormData = () => {
        const formData = new FormData();
        formData.set("id", "course-123");
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-3415");
        formData.set("credits", "1");
        formData.set("status", "in_progress");
        formData.set("prerequisites", "");
        return formData;
    };



    const mockLoggedInUser = () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: { id: "user-1234" }
            }
        });

        createClient.mockResolvedValue({
            auth: { getUser }
        });

        return getUser;
    };

    it("returns an error when the user is not signed in", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: null }
        });

        createClient.mockResolvedValue({
            auth: { getUser }
        });

        const result = await updateCourse({}, validFormData());

        expect(result).toEqual({
            error: "You must be signed in to update a course."
        });
    });

    it("returns an error if course ID does not exist", async () => {
        mockLoggedInUser();

        const maybeSingle = vi.fn().mockResolvedValue({
            data: null,
            error: null
        });

        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const result = await updateCourse({}, validFormData());

        expect(result).toEqual({
            error: "Course not found."
        });

        expect(update).not.toHaveBeenCalled();
    });

    it("course is updated when valid course ID exists and information is valid", async () => {
        mockLoggedInUser();

        const maybeSingle = vi.fn().mockResolvedValue({
            data: { id: "course-123" },
            error: null
        });

        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });
        const prerequisiteEq = vi.fn()
            .mockResolvedValueOnce({
                data: [
                    {
                        id: "course-123",
                        course_code: "COMP-3415",
                        prerequisites: []
                    }
                ],
                error: null
            })
            .mockResolvedValueOnce({
                data: [],
                error: null
            });

        const prerequisiteSelect = vi.fn().mockReturnValue({
            eq: prerequisiteEq
        });

        const from = vi.fn().mockReturnValue({
            select: prerequisiteSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const result = await updateCourse({}, validFormData());

        expect(from).toHaveBeenCalledWith("student_courses");

        expect(update).toHaveBeenCalledWith({
            course_name: "Software Engineering",
            course_code: "COMP-3415",
            credits: 1,
            status: "in_progress",
            prerequisites: [],
            class_days: null,
            class_start: null,
            class_end: null
        });

        expect(firstEq).toHaveBeenCalledWith("id", "course-123");
        expect(secondEq).toHaveBeenCalledWith("user_id", "user-1234");
        expect(select).toHaveBeenCalledWith("id");
        expect(redirect).toHaveBeenCalledWith("/courses");
        expect(result).toBeUndefined();
    });

    it("returns an error when course ID is empty", async () => {
        mockLoggedInUser();

        const formData = validFormData();
        formData.set("id", "");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "A valid course ID is required.", values: expectedValues(formData)
        });
    });

    it("returns an error when course name is empty", async () => {
        mockLoggedInUser();

        const formData = validFormData();
        formData.set("course_name", "");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Course name can not be empty and must contain at least one letter.", values: expectedValues(formData)
        });
    });

    it("returns an error when course name does not contain at least one letter", async () => {
        mockLoggedInUser();

        const formData = validFormData();
        formData.set("course_name", "123456");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Course name can not be empty and must contain at least one letter.", values: expectedValues(formData)
        });
    });

    it("returns an error when course code is empty", async () => {
        mockLoggedInUser();

        const formData = validFormData();
        formData.set("course_code", "");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Course code must be in the format ABCD-#### and is required.", values: expectedValues(formData)
        });
    });

    it("returns an error when course code does not fit the AAAA-#### regex", async () => {
        mockLoggedInUser();

        const formData = validFormData();
        formData.set("course_code", "COMP-123");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Course code must be in the format ABCD-#### and is required.", values: expectedValues(formData)
        });
    });

    it("returns an error when credits are empty", async () => {
        mockLoggedInUser();

        const eq = vi.fn().mockResolvedValue({
            data: [
                    {
                        id: "course-123",
                        course_code: "COMP-3415",
                        prerequisites: []
                    }
                ],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("credits", "");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Number of credits is required.", values: expectedValues(formData)
        });
    });

    it("returns an error when credit number is invalid", async () => {
        mockLoggedInUser();

        const eq = vi.fn().mockResolvedValue({
            data: [
                    {
                        id: "course-123",
                        course_code: "COMP-3415",
                        prerequisites: []
                    }
                ],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("credits", "-1");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Number of credits must be a positive number.", values: expectedValues(formData)
        });
    });

    it("returns an error when credits are not a number", async () => {
        mockLoggedInUser();

        const eq = vi.fn().mockResolvedValue({
            data: [
                    {
                        id: "course-123",
                        course_code: "COMP-3415",
                        prerequisites: []
                    }
                ],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("credits", "abc");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Number of credits must be a positive number.", values: expectedValues(formData)
        });
    });

    it("returns an error when course status is invalid", async () => {
        mockLoggedInUser();

        const eq = vi.fn().mockResolvedValue({
            data: [
                    {
                        id: "course-123",
                        course_code: "COMP-3415",
                        prerequisites: []
                    }
                ],
            error: null
        });

        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("status", "not_a_status");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Please select a valid course status.", values: expectedValues(formData)
        });
    });

    it("returns an error when the database update fails", async () => {
        mockLoggedInUser();

        const maybeSingle = vi.fn().mockResolvedValue({
            data: null,
            error: { message: "Error in database" }
        });

        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });
        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                    {
                        id: "course-123",
                        course_code: "COMP-3415",
                        prerequisites: []
                    }
                ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const result = await updateCourse({}, validFormData());

        expect(result).toEqual({
            error: "Unable to update course. Please try again.", values: expectedValues(validFormData())
        });
    });

    it("US-09 AC2: rejects circular prerequisites when updating a course", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: ["COMP-2000"]
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    prerequisites: []
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const update = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        const formData = new FormData();
        formData.set("id", "course-2");
        formData.set("course_name", "Programming 101");
        formData.set("course_code", "COMP-2000");
        formData.set("credits", "1");
        formData.set("status", "completed");
        formData.set("prerequisites", "COMP-1000");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Editing this course with this prerequisite would cause a circular prerequisite.", values: expectedValues(formData)
        });

        expect(update).not.toHaveBeenCalled();
    });
    
    it("US-09 AC3: rejects a prerequisite that does not exist already when updating a course", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-123",
                    course_code: "COMP-3145",
                    prerequisites: []
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const update = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        const formData = new FormData();
        formData.set("id", "course-123");
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-3145");
        formData.set("credits", "1");
        formData.set("status", "completed");
        formData.set("prerequisites", "COMP-9999");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "Prerequisite courses not found: COMP-9999. Please add them first then try again.", values: expectedValues(formData)
        });

        expect(update).not.toHaveBeenCalled();
    });

    it("updates dependent prerequisites when a course code is renamed", async () => {
        mockLoggedInUser();

        const maybeSingle = vi.fn()
            .mockResolvedValueOnce({
                data: { id: "course-1" },
                error: null
            })
            .mockResolvedValueOnce({
                data: { id: "course-2" },
                error: null
            });

        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });

        const prerequisiteEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: []
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    prerequisites: ["COMP-1000"]
                }
            ],
            error: null
        });

        const prerequisiteSelect = vi.fn().mockReturnValue({
            eq: prerequisiteEq
        });

        const from = vi.fn().mockReturnValue({
            select: prerequisiteSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("id", "course-1");
        formData.set("course_code", "COMP-1500");
        formData.set("status", "completed");

        const result = await updateCourse({}, formData);

        expect(update).toHaveBeenCalledWith(
            expect.objectContaining({
                course_code: "COMP-1500"
            })
        );

        expect(update).toHaveBeenCalledWith({
            prerequisites: ["COMP-1500"]
        });

        expect(update).toHaveBeenCalledTimes(2);

        expect(firstEq).toHaveBeenCalledWith("id", "course-2");

        expect(redirect).toHaveBeenCalledWith("/courses");
        expect(result).toBeUndefined();
    });

    it("returns an error when updating dependent prerequisites fails", async () => {
        mockLoggedInUser();

        const maybeSingle = vi.fn()
            .mockResolvedValueOnce({
                data: { id: "course-1" },
                error: null
            })
            .mockResolvedValueOnce({
                data: null,
                error: { message: "Database update failed" }
            });

        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });

        const prerequisiteEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: []
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    prerequisites: ["COMP-1000"]
                }
            ],
            error: null
        });

        const prerequisiteSelect = vi.fn().mockReturnValue({
            eq: prerequisiteEq
        });

        const from = vi.fn().mockReturnValue({
            select: prerequisiteSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("id", "course-1");
        formData.set("course_code", "COMP-1500");
        formData.set("status", "completed");

        const result = await updateCourse({}, formData);

        // the course update would still succeed
        expect(update).toHaveBeenCalledWith(
            expect.objectContaining({
                course_code: "COMP-1500"
            })
        );

        expect(update).toHaveBeenCalledWith({
            prerequisites: ["COMP-1500"]
        });

        expect(update).toHaveBeenCalledTimes(2);

        expect(result).toEqual({ // error when actually updating dependents
            error: "Course was renamed, but some dependent prerequisites could not be updated.", values: expectedValues(formData)
        });

        expect(redirect).not.toHaveBeenCalled();
    });

    it("prevents changing a completed prerequisite to failed when another course depends on it", async () => {
        mockLoggedInUser();

        const prerequisiteEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    status: "completed",
                    prerequisites: []
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    status: "in_progress",
                    prerequisites: ["COMP-1000"]
                }
            ],
            error: null
        });

        const prerequisiteSelect = vi.fn().mockReturnValue({
            eq: prerequisiteEq
        });

        const update = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prerequisiteSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("id", "course-1");
        formData.set("course_code", "COMP-1000");
        formData.set("status", "failed");

        const result = await updateCourse({}, formData);

        expect(result).toEqual({
            error: "You cannot change the status of COMP-1000 as it is required by the following course(s): COMP-2000", values: expectedValues(formData)
        });

        expect(update).not.toHaveBeenCalled();
        expect(redirect).not.toHaveBeenCalled();
    });

    it("allows changing a completed prerequisite to in_progress when another course depends on it", async () => {
        mockLoggedInUser();

        const maybeSingle = vi.fn().mockResolvedValue({
            data: { id: "course-1" },
            error: null
        });

        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });

        const prerequisiteEq = vi.fn()
            .mockResolvedValueOnce({
                data: [
                    {
                        id: "course-1",
                        course_code: "COMP-1000",
                        status: "completed",
                        prerequisites: []
                    },
                    {
                        id: "course-2",
                        course_code: "COMP-2000",
                        status: "in_progress",
                        prerequisites: ["COMP-1000"]
                    }
                ],
                error: null
            })
            .mockResolvedValueOnce({
                data: [
                    {
                        course_code: "COMP-2000",
                        status: "in_progress"
                    }
                ],
                error: null
            });

        const prerequisiteSelect = vi.fn().mockReturnValue({
            eq: prerequisiteEq
        });

        const from = vi.fn().mockReturnValue({
            select: prerequisiteSelect,
            update
        });

        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({
                    data: { user: { id: "user-1234" } }
                })
            },
            from
        });

        const formData = validFormData();
        formData.set("id", "course-1");
        formData.set("course_code", "COMP-1000");
        formData.set("status", "in_progress");

        const result = await updateCourse({}, formData);

        expect(update).toHaveBeenCalledWith(
            expect.objectContaining({
                status: "in_progress",
                course_code: "COMP-1000"
            })
        );

        expect(update).toHaveBeenCalledTimes(1);
        expect(redirect).toHaveBeenCalledWith("/courses");
        expect(result).toBeUndefined();
    });
});

describe("deleteCourse", () => {
    it("error is returned when the user is not signed in", async () => {  
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: null
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const result = await deleteCourse("fake-course");

        expect(result).toEqual({
            error: "You must be signed in to delete a course."
        });
    });

    it("course is deleted when valid course ID is given by user that is logged in", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const maybeSingle = vi.fn().mockResolvedValue({
            data: {
                id: "fake-course"
            },
            error: null
        });

        const select = vi.fn().mockReturnValue({
            maybeSingle,
        });

        const secondEq = vi.fn().mockReturnValue({
            select,
        });

        const firstEq = vi.fn().mockReturnValue({
            eq: secondEq,
        });

        const deleteQuery = vi.fn().mockReturnValue({
            eq: firstEq,
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "fake-course",
                    course_code: "COMP-2477",
                    prerequisites: []
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            delete: deleteQuery,
        });
        
        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        await deleteCourse("fake-course");

        expect(from).toHaveBeenCalledWith("student_courses");
        expect(firstEq).toHaveBeenCalledWith("id", "fake-course");
        expect(secondEq).toHaveBeenCalledWith("user_id", "user-1234");
        expect(redirect).toHaveBeenCalledWith("/courses");
    });

    it("error is returned when course ID is empty", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
        });

        const result = await deleteCourse("");

        expect(result).toEqual({
            error: "A course ID is required."
        });
    });

    it("error is returned when course id is not found or permission is not granted", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const maybeSingle = vi.fn().mockResolvedValue({
            data: null,
            error: null
        });

        const select = vi.fn().mockReturnValue({
            maybeSingle,
        });

        const secondEq = vi.fn().mockReturnValue({
            select,
        });

        const firstEq = vi.fn().mockReturnValue({
            eq: secondEq,
        });

        const deleteQuery = vi.fn().mockReturnValue({
            eq: firstEq,
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "fake-course",
                    course_code: "COMP-2477",
                    prerequisites: []
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            delete: deleteQuery,
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        const result = await deleteCourse("fake-course");

        expect(result).toEqual({
            error: "Course not found or you do not have permission to delete it."
        });
    });

    
    it("error is returned when database delete failed", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const maybeSingle = vi.fn().mockResolvedValue({
            data: null,
            error: {
                message: "Error in database"
            }
        });

        const select = vi.fn().mockReturnValue({
            maybeSingle,
        });

        const secondEq = vi.fn().mockReturnValue({
            select,
        });

        const firstEq = vi.fn().mockReturnValue({
            eq: secondEq,
        });

        const deleteQuery = vi.fn().mockReturnValue({
            eq: firstEq,
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "fake-course",
                    course_code: "COMP-2477",
                    prerequisites: []
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            delete: deleteQuery,
        });

        createClient.mockResolvedValue({
            auth: {
                getUser,
            },
            from,
        });

        const result = await deleteCourse("fake-course");

        expect(result).toEqual({
            error: "Unable to delete course. Please try again."
        });
    });

    it("US-09 AC4: blocks deletion with alert when other courses depend on the course", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: []
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    prerequisites: ["COMP-1000"]
                },
                {
                    id: "course-3",
                    course_code: "COMP-3000",
                    prerequisites: ["COMP-1000"]
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const deleteQuery = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            delete: deleteQuery
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        const result = await deleteCourse("course-1");

        expect(result).toEqual({
            error: "This course is required by the following course(s): COMP-2000, COMP-3000. Deleting it will also remove it from their prerequisite lists. Please confirm."
        });

        expect(deleteQuery).not.toHaveBeenCalled();
    });

    it("US-09 AC4: allows deletion after confirmation when dependent courses exist", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: []
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    prerequisites: ["COMP-1000"]
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const maybeSingle = vi.fn().mockResolvedValue({
            data: { id: "course-1" },
            error: null
        });

        const select = vi.fn().mockReturnValue({ maybeSingle });

        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });

        const deleteQuery = vi.fn().mockReturnValue({
            eq: firstEq
        });

        const updateMaybeSingle = vi.fn().mockResolvedValue({
            data: { id: "course-2" },
            error: null
        });

        const updateSelect = vi.fn().mockReturnValue({
            maybeSingle: updateMaybeSingle
        });

        const updateSecondEq = vi.fn().mockReturnValue({
            select: updateSelect
        });

        const updateFirstEq = vi.fn().mockReturnValue({
            eq: updateSecondEq
        });

        const updateQuery = vi.fn().mockReturnValue({
            eq: updateFirstEq
        });
        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            update: updateQuery,
            delete: deleteQuery
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        await deleteCourse("course-1", true);

        expect(updateQuery).toHaveBeenCalledWith({
            prerequisites: []
        });

        expect(updateFirstEq).toHaveBeenCalledWith("id", "course-2");
        expect(updateSecondEq).toHaveBeenCalledWith("user_id", "user-1234");

        expect(deleteQuery).toHaveBeenCalled();
        expect(firstEq).toHaveBeenCalledWith("id", "course-1");
        expect(secondEq).toHaveBeenCalledWith("user_id", "user-1234");
        expect(redirect).toHaveBeenCalledWith("/courses");
    });

    it("returns Course not found when deleting a nonexistent course", async() => {
        const getUser = vi.fn().mockResolvedValue({
            data: {
                user: {
                    id: "user-1234"
                }
            }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: []
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });

        const deleteQuery = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            delete: deleteQuery
        });

        createClient.mockResolvedValue({
            auth: {
                getUser
            },
            from
        });

        const result = await deleteCourse("fake-course");

        expect(result).toEqual({
            error: "Course not found."
        });

        expect(deleteQuery).not.toHaveBeenCalled();
    });

    it("US-09 AC4: prevents deletion when updating dependent prerequisites fails", async () => {
        const getUser = vi.fn().mockResolvedValue({
            data: { user: { id: "user-1234" } }
        });

        const prereqEq = vi.fn().mockResolvedValue({
            data: [
                {
                    id: "course-1",
                    course_code: "COMP-1000",
                    prerequisites: []
                },
                {
                    id: "course-2",
                    course_code: "COMP-2000",
                    prerequisites: ["COMP-1000"]
                }
            ],
            error: null
        });

        const prereqSelect = vi.fn().mockReturnValue({
            eq: prereqEq
        });
        
        const updateMaybeSingle = vi.fn().mockResolvedValue({
            data: null,
            error: { message: "Database update failed" }
        });

        const updateSelect = vi.fn().mockReturnValue({
            maybeSingle: updateMaybeSingle
        });

        const updateSecondEq = vi.fn().mockReturnValue({
            select: updateSelect
        });

        const updateFirstEq = vi.fn().mockReturnValue({
            eq: updateSecondEq
        });

        const updateQuery = vi.fn().mockReturnValue({
            eq: updateFirstEq
        });

        const deleteQuery = vi.fn();

        const from = vi.fn().mockReturnValue({
            select: prereqSelect,
            update: updateQuery,
            delete: deleteQuery
        });

        createClient.mockResolvedValue({
            auth: { getUser },
            from
        });

        const result = await deleteCourse("course-1", true);

        expect(updateQuery).toHaveBeenCalledWith({
            prerequisites: []
        });

        expect(result).toEqual({
            error: "Unable to update dependent prerequisites. Course was not deleted."
        });

        expect(deleteQuery).not.toHaveBeenCalled();
        expect(redirect).not.toHaveBeenCalled();
    });

});

describe("updateCourse recalculates the saved plan (us-05)", () => {
    const formWithStatus = (status: string) => {
        const formData = new FormData();
        formData.set("id", "course-123");
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-3415");
        formData.set("credits", "1");
        formData.set("status", status);
        formData.set("prerequisites", "");
        return formData;
    };

    // the course is saved with previousStatus before the edit
    const mockUpdate = (previousStatus: string) => {
        const maybeSingle = vi.fn().mockResolvedValue({ data: { id: "course-123" }, error: null });
        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });
        const coursesEq = vi.fn().mockResolvedValue({
            data: [{ id: "course-123", course_code: "COMP-3415", status: previousStatus, prerequisites: [] }],
            error: null
        });
        const from = vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({ eq: coursesEq }),
            update
        });

                
        createClient.mockResolvedValue({
            auth: {
                getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1234" } } })
            },
            from
        });
    };

    it("shows the updated plan when the status changes and a plan is saved", async () => {
        redirect.mockReset();
        recalculateSavedPlan.mockReset().mockResolvedValue({
            course: "COMP-3415", status: "failed", from: 1, to: 2, moved: []
        });
        mockUpdate("in_progress");

        await updateCourse({}, formWithStatus("failed"));

        expect(recalculateSavedPlan).toHaveBeenCalledWith(expect.anything(), "user-1234", "COMP-3415", "failed");
        expect(redirect).toHaveBeenCalledWith("/plan?changed=COMP-3415");
    });

    it("goes back to the course list when there is no saved plan", async () => {
        redirect.mockReset();
        recalculateSavedPlan.mockReset().mockResolvedValue(null);
        mockUpdate("in_progress");

        await updateCourse({}, formWithStatus("completed"));

        expect(recalculateSavedPlan).toHaveBeenCalled();
        expect(redirect).toHaveBeenCalledWith("/courses");
    });

    it("does not touch the plan when the status stays the same", async () => {
        redirect.mockReset();
        recalculateSavedPlan.mockReset();
        mockUpdate("failed");

        await updateCourse({}, formWithStatus("failed"));

        expect(recalculateSavedPlan).not.toHaveBeenCalled();
        expect(redirect).toHaveBeenCalledWith("/courses");
    });
});

describe("class times validation (issue #34)", () => {
    const NEEDS_ALL = "Class times need a start time, an end time, and at least one day.";
    const END_AFTER_START = "Class end time must be after the start time.";

    // a completed course with no prerequisites, so only the class times matter
    const courseForm = (days: string[], start: string, end: string) => {
        const formData = new FormData();
        formData.set("id", "course-123");
        formData.set("course_name", "Software Engineering");
        formData.set("course_code", "COMP-3415");
        formData.set("credits", "0.5");
        formData.set("status", "completed");
        formData.set("prerequisites", "");
        days.forEach(day => formData.append("class_days", day));
        formData.set("class_start", start);
        formData.set("class_end", end);
        return formData;
    };

    const mockDatabase = () => {
        const insert = vi.fn().mockResolvedValue({ error: null });
        const maybeSingle = vi.fn().mockResolvedValue({ data: { id: "course-123" }, error: null });
        const select = vi.fn().mockReturnValue({ maybeSingle });
        const secondEq = vi.fn().mockReturnValue({ select });
        const firstEq = vi.fn().mockReturnValue({ eq: secondEq });
        const update = vi.fn().mockReturnValue({ eq: firstEq });
        const coursesEq = vi.fn().mockResolvedValue({
            data: [{ id: "course-123", course_code: "COMP-3415", status: "completed", prerequisites: [] }],
            error: null
        });
        const from = vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({ eq: coursesEq }),
            insert,
            update
        });

        createClient.mockResolvedValue({
            auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1234" } } }) },
            from
        });

        return { insert, update };
    };

    const invalid: [string, string[], string, string, string][] = [
        ["only a start time", ["MON"], "10:00", "", NEEDS_ALL],
        ["only an end time", ["MON"], "", "11:00", NEEDS_ALL],
        ["times without a day", [], "10:00", "11:00", NEEDS_ALL],
        ["only an unknown day", ["SAT"], "10:00", "11:00", NEEDS_ALL],
        ["an end before the start", ["MON"], "11:00", "10:00", END_AFTER_START],
        ["an end equal to the start", ["MON"], "10:00", "10:00", END_AFTER_START],
        ["a time that does not exist", ["MON"], "25:00", "26:00", "Class times must be in the format HH:MM."],
    ];

    it.each(invalid)("rejects %s when adding or updating", async (_, days, start, end, error) => {
        const { insert, update } = mockDatabase();

        const kept = expect.objectContaining({
            class_days: days.filter(day => day !== "SAT"),
            class_start: start,
            class_end: end
        });

        expect(await createCourse({}, courseForm(days, start, end))).toEqual({ error, values: kept });
        expect(await updateCourse({}, courseForm(days, start, end))).toEqual({ error, values: kept });
        expect(insert).not.toHaveBeenCalled();
        expect(update).not.toHaveBeenCalled();
    });

    it("saves the days in week order with the times", async () => {
        const { insert, update } = mockDatabase();
        const expected = expect.objectContaining({
            class_days: ["TUE", "THU"],
            class_start: "10:00",
            class_end: "11:30"
        });

        await createCourse({}, courseForm(["THU", "TUE"], "10:00", "11:30"));
        await updateCourse({}, courseForm(["THU", "TUE"], "10:00", "11:30"));

        expect(insert).toHaveBeenCalledWith(expected);
        expect(update).toHaveBeenCalledWith(expected);
    });

    it("clears the class times when they are removed", async () => {
        const { update } = mockDatabase();

        await updateCourse({}, courseForm([], "", ""));

        expect(update).toHaveBeenCalledWith(
            expect.objectContaining({ class_days: null, class_start: null, class_end: null })
        );
    });

    it("allows days without times", async () => {
        const { insert } = mockDatabase();

        await createCourse({}, courseForm(["MON"], "", ""));

        expect(insert).toHaveBeenCalledWith(
            expect.objectContaining({ class_days: ["MON"], class_start: null, class_end: null })
        );
    });
});
