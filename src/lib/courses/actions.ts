"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { recalculateSavedPlan } from "@/lib/planner/saved-plan";
import { CLASS_DAYS } from "@/lib/courses/class-times";
import type { ClassDay } from "@/types/course";
import { checkPrerequisites, normalizeCourseCode, findDependentCourses, findMissingPrerequisitesInCourseList, looksForCircularPrerequisite} from "@/lib/prerequisites/check";

export type CourseActionState = {
    error?: string;
    values?: {
        course_name?: string;
        course_code?: string;
        credits?: string;
        status?: "completed" | "in_progress" | "dropped" | "failed";
        prerequisites?: string;
        class_days?: ClassDay[];
        class_start?: string;
        class_end?: string;
    };
};


const prerequisiteRegex = /^[A-Za-z]{4}-\d{4}(\s*,\s*[A-Za-z]{4}-\d{4})*$/;

function parsePrerequisites(value: string): string[] {
    return value.split(",").map(code => normalizeCourseCode(code)).filter(code => code !== "");
}

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

function readClassTimes(formData: FormData) {
    const selected = formData.getAll("class_days");
    return {
        class_days: CLASS_DAYS.map(day => day.value).filter(day => selected.includes(day)),
        class_start: String(formData.get("class_start") ?? "").trim(),
        class_end: String(formData.get("class_end") ?? "").trim(),
    };
}

// class times are optional, but one time needs both times and a day (issue #34)
function parseClassTimes({ class_days: days = [], class_start: start = "", class_end: end = "" }: NonNullable<CourseActionState["values"]>) {
    if (start || end) {
        if (!start || !end || days.length === 0) {
            return { error: "Class times need a start time, an end time, and at least one day." };
        }
        if (!timeRegex.test(start) || !timeRegex.test(end)) {
            return { error: "Class times must be in the format HH:MM." };
        }
        if (end <= start) {
            return { error: "Class end time must be after the start time." };
        }
    }

    return {
        classTimes: {
            class_days: days.length > 0 ? days : null,
            class_start: start || null,
            class_end: end || null
        }
    };
}

// fetches the students courses with their prereqs to be used in later functions
async function getStudentCoursesForPrerequisites(userId: string) {
    const supabase = await createClient();

    return supabase
        .from("student_courses")
        .select("id, course_code, prerequisites, status")
        .eq("user_id", userId);
}

// get the required info for findDependentCourses to be able to search for the courses that an attempted deleted course is needed for
export async function getAnyDependentCourses(courseId: string): Promise<string[] | null | "not_found"> {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if(!user || !courseId.trim()) {
        return null;
    }

    const { data: studentCourses, error} = await supabase
        .from("student_courses")
        .select("id, course_code, prerequisites")
        .eq("user_id", user.id);

    if (error) {
        console.error("Failed to load courses: ", error);
        return null;
    }

    const targetCourse = studentCourses?.find(course => course.id === courseId);

    if (!targetCourse) {
        return "not_found";
    }

    return findDependentCourses(targetCourse.course_code, studentCourses ?? []);

}

export async function createCourse(_previousState: CourseActionState, formData: FormData) {
    const supabase = await createClient();
    const {data: {user}, } = await supabase.auth.getUser(); // assigning to logged in user

    if (!user) {
        return {
            error: "You must be signed in to add a course."
        };
    }

    // Get submitted values
    const courseName = formData.get("course_name");
    const courseCode = formData.get("course_code");
    const credits = formData.get("credits");
    const status = formData.get("status");
    const prerequisiteInputs = formData.get("prerequisites");

    // Preserve submitted values
    const values: NonNullable<CourseActionState["values"]> = {
        course_name: typeof courseName === "string" ? courseName : "",
        course_code: typeof courseCode === "string" ? courseCode : "",
        credits: typeof credits === "string" ? credits : "",
        prerequisites:typeof prerequisiteInputs === "string" ? prerequisiteInputs : "",
        status:
            status === "completed" ||
            status === "in_progress" ||
            status === "dropped" ||
            status === "failed"
                ? status
                : undefined,
        ...readClassTimes(formData),
    };

    // validation of form data
    if (typeof courseName !== "string" || courseName.trim() === "" || !/[A-Za-z]/.test(courseName)) {
        return {
            error: "Course name can not be empty and must contain at least one letter.", values,
        };
    }
    if (typeof courseCode !== "string" || courseCode.trim() === "" || !/^[A-Za-z]{4}-\d{4}$/.test(courseCode.trim())) {
        return {
            error: "Course code must be in the format ABCD-#### and is required.", values,
        };
    }

    // follows ABCD-####,EFGH-#### format
    if (typeof prerequisiteInputs !== "string" || (prerequisiteInputs.trim() !== "" && !prerequisiteRegex.test(prerequisiteInputs.trim()))) {
        return {
            error: "Invalid prerequisite input. It must be in COMP-2412, CALC-1311 format if there are multiple prerequisites.", values,
        };
    }

    const prerequisites = parsePrerequisites(prerequisiteInputs);

    // make sure that the prereqs do not include the current course itself
    if (prerequisites.includes(normalizeCourseCode(courseCode))) {
        return {
            error: "A course cannot be the prerequisite to itself.", values,
        }
    }

    const { data: studentCourses, error: queryError } =
        await getStudentCoursesForPrerequisites(user.id);

    if (queryError || !studentCourses) {
        console.error("Failed to load courses: ", queryError);
        return {
            error: "There was an issue loading your courses. Please try again.", values,
        };
    }

    const missingPrerequisites = findMissingPrerequisitesInCourseList(
        prerequisites,
        studentCourses
    );

    // any prerequisite found here is not in the course list already, and needs to be added first
    if (missingPrerequisites.length > 0) {
        return {
            error: `Prerequisite courses not found: ${missingPrerequisites.join(", ")}. Please add them first then try again.`, values,
        };
    }

    // checks if a cycle was detected
    if (looksForCircularPrerequisite(courseCode, prerequisites, studentCourses)) {
        return {
            error: "Adding this course with this prerequisite would cause a circular prerequisite.", values,
        };
    }

    if (typeof credits !== "string" || credits.trim() === "") {
        return {
            error: "Number of credits must be suitable and is required.", values,
        };
    }
    const creditsAsNumber = Number(credits);
    if (!Number.isFinite(creditsAsNumber) || creditsAsNumber <= 0) {
        return {
            error: "Number of credits must be a positive number.", values,
        };
    }

    const statusTypes = ["completed", "in_progress", "dropped", "failed"];
    if (typeof status !== "string" || !statusTypes.includes(status)) {
        return {
            error: "Status must be completed, in_progress, dropped, or failed.", values,
        };
    }

    const { classTimes, error: classTimesError } = parseClassTimes(values);
    if (!classTimes) {
        return { error: classTimesError, values };
    }

    // block in-progress course if prerequisites are missing (us-03)
    if (status === "in_progress") {
        const { data: studentCourses, error: queryError } = await supabase
            .from("student_courses")
            .select("course_code, status")
            .eq("user_id", user.id);

        if (queryError) {
            console.error("Failed to check prerequisites: ", queryError);
            return {
                error: "Could not check prerequisites.", values,
            };
        }

        const result = checkPrerequisites(courseCode, studentCourses ?? [], {[normalizeCourseCode(courseCode)]: prerequisites});
        if (!result.eligible) {
            return {
                error: `Missing prerequisites: ${result.missing.join(", ")}`, values,
            };
        }
    }
    
    const {error} = await supabase.from("student_courses").insert( // database insert
        {
            user_id: user.id,
            course_name: courseName.trim(),
            course_code: courseCode.trim(),
            credits: creditsAsNumber,
            status: status,
            prerequisites: prerequisites,
            ...classTimes
        }
    )

    if (error) {
        console.error("Failed to create course: ", error);

        return {
            error: "Unable to add course. Please try again.", values,
        };
    }
    redirect(`/courses?added=${encodeURIComponent(normalizeCourseCode(courseCode))}`);
}

export async function updateCourse(_previousState: CourseActionState,formData: FormData): Promise<CourseActionState> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return {
            error: "You must be signed in to update a course."
        };
    }

    const courseId = formData.get("id");
    const courseName = formData.get("course_name");
    const courseCode = formData.get("course_code");
    const credits = formData.get("credits");
    const status = formData.get("status");
    const prerequisiteInputs = formData.get("prerequisites");

    const values: NonNullable<CourseActionState["values"]> = {
        course_name: typeof courseName === "string" ? courseName : "",
        course_code: typeof courseCode === "string" ? courseCode : "",
        credits: typeof credits === "string" ? credits : "",
        prerequisites:
        typeof prerequisiteInputs === "string" ? prerequisiteInputs : "",
        status:
            status === "completed" ||
            status === "in_progress" ||
            status === "dropped" ||
            status === "failed" ? status : undefined,
        ...readClassTimes(formData),
    };

    // validation of form data
    if (typeof courseId !== "string" || courseId.trim() === "") {
        return {
            error: "A valid course ID is required.", values,
        };
    }

    if (typeof courseName !== "string" || courseName.trim() === "" || !/[A-Za-z]/.test(courseName)) {
        return {
            error: "Course name can not be empty and must contain at least one letter.", values,
        };
    }
    if (typeof courseCode !== "string" || courseCode.trim() === "" || !/^[A-Za-z]{4}-\d{4}$/.test(courseCode.trim())) {
        return {
            error: "Course code must be in the format ABCD-#### and is required.", values,
        };
    }

    if (typeof prerequisiteInputs !== "string" || (prerequisiteInputs.trim() !== "" && !prerequisiteRegex.test(prerequisiteInputs.trim()))) {
        return {
            error: "Invalid prerequisite input. It must be in COMP-2412, CALC-1311 format if there are multiple prerequisites.", values,
        };
    }

    const prerequisites = parsePrerequisites(prerequisiteInputs);

    if (prerequisites.includes(normalizeCourseCode(courseCode))) {
        return {
            error: "A course cannot be the prerequisite to itself.", values,
        }
    }

    const { data: studentCourses, error: queryError } =
        await getStudentCoursesForPrerequisites(user.id);

    if (queryError || !studentCourses) {
        console.error("Failed to load courses: ", queryError);
        return {
            error: "There was an issue with validating your courses. Please try again.", values,
        };
    }

    // gets the original course by id to use to find the course code that is changing
    const originalCourse = studentCourses.find( 
        course => course.id === courseId
    );

    if (!originalCourse) {
        return {
            error: "Course not found."
        };
    }

    const oldCourseCode = normalizeCourseCode(originalCourse.course_code);
    const newCourseCode = normalizeCourseCode(courseCode);

    // checks if any of the current studentCourses are equal to the newCourseCode
    const preventDuplicateCourse = studentCourses.some(
        course => 
            course.id !== courseId &&
            normalizeCourseCode(course.course_code) === newCourseCode
    );

    if (preventDuplicateCourse) {
        return {
            error: `Please try a different course code, another course already uses ${newCourseCode}`, values,
        };
    }

    const dependentCourses = studentCourses 
    // grabs any course that has the oldCourseCode in their prereq list
        .filter(course =>
            course.id !== courseId && 
            course.prerequisites.some((prereq: string) => normalizeCourseCode(prereq) === oldCourseCode)
        )
        // puts any course that had the originalCourse as a prereq in the list with it's id and updated prereq list
        .map(course => ({
            id: course.id,
            prerequisites: course.prerequisites.map((prereq: string) =>
                normalizeCourseCode(prereq) === oldCourseCode ? newCourseCode : prereq
            )
        }));

    // will allow the DFS logic to search through the updated courses
    const newStudentCourses = studentCourses.map(course => {
            // currently edited course
            if (course.id === courseId) {
                return {
                    course_code: newCourseCode,
                    prerequisites
                };
            }

            // looks if the course being checked is already in the dependent list
            const dependent = dependentCourses.find(dependent => dependent.id === course.id);
            
            return {
                course_code: normalizeCourseCode(course.course_code),
                // uses dependent prereqs if already in list, or normal prereqs if not
                prerequisites: dependent ? dependent.prerequisites : course.prerequisites
            };
    });
    // the status before this edit, to know whether the plan needs updating (us-05)
    const previousStatus = originalCourse.status;

    const missingPrerequisites = findMissingPrerequisitesInCourseList(
        prerequisites,
        newStudentCourses
    );

    if (missingPrerequisites.length > 0) {
        return {
            error: `Prerequisite courses not found: ${missingPrerequisites.join(", ")}. Please add them first then try again.`, values,
        };
    }

    if (looksForCircularPrerequisite(newCourseCode, prerequisites, newStudentCourses)) {
        return {
            error: "Editing this course with this prerequisite would cause a circular prerequisite.", values,
        };
    }

    if (typeof credits !== "string" || credits.trim() === "") {
        return {
            error: "Number of credits is required.", values,
        };
    }

    const creditsAsNumber = Number(credits);

    if (!Number.isFinite(creditsAsNumber) || creditsAsNumber <= 0) {
        return {
            error: "Number of credits must be a positive number.", values,
        };
    }

    const statusTypes = [
        "completed",
        "in_progress",
        "dropped",
        "failed"
    ];

    if (typeof status !== "string" || !statusTypes.includes(status)) {
        return {
            error: "Please select a valid course status.", values,
        };
    }

    const { classTimes, error: classTimesError } = parseClassTimes(values);
    if (!classTimes) {
        return { error: classTimesError, values };
    }

    // only run prereq validation when course is in progress
    if (status === "in_progress") {
        const { data: studentCourses, error: queryError } = await supabase
            .from("student_courses")
            .select("course_code, status")
            .eq("user_id", user.id);
        
        if(queryError) {
            console.error("Failed to check prerequistites", queryError);
            return {
                error: "Could not check prerequisites. Please try again.", values,
            };
        }

        const result = checkPrerequisites(courseCode, studentCourses ?? [], {[normalizeCourseCode(courseCode)]: prerequisites});
        if (!result.eligible) {
            return {
                error: `Missing prerequisites: ${result.missing.join(", ")}`, values,
            };
        }
    }

    // checks the original status with new status
    // new status can still be inprogress because the planner will just generate the plan with the prerequisites in earlier terms instead
    if(originalCourse.status === "completed" && (status === "failed" || status === "dropped")) {
        const changedCourses = studentCourses.filter(course =>
            course.id !== courseId &&
            (course.status === "in_progress" || course.status === "completed") && // if the course is in progress or completed, and a prereq is now failed or dropped it will add it to the list
            course.prerequisites.some(
                (prereq: string) => normalizeCourseCode(prereq) === oldCourseCode
            )
        );

        // if there is at least one dependent course
        if(changedCourses.length > 0) {
            return {
                error: `You cannot change the status of ${oldCourseCode} as it is required by the following course(s): ${changedCourses.map(course => course.course_code).join(", ")}`, values,
            };
        }
    }

    // Update only the course belonging to the logged-in user
    const { data, error } = await supabase
        .from("student_courses")
        .update({
            course_name: courseName.trim(),
            course_code: courseCode.trim(),
            credits: creditsAsNumber,
            status: status,
            prerequisites: prerequisites,
            ...classTimes
        })
        .eq("id", courseId)
        .eq("user_id", user.id)
        .select("id")
        .maybeSingle();

    if (error) {
        console.error("Failed to update course:", error);

        return {
            error: "Unable to update course. Please try again.", values,
        };
    }

    if (!data) {
        return {
            error: "Course not found or you do not have permission to update it.", values,
        };
    }

    // update the dependents in supabase if the course code was changed
    if (oldCourseCode !== newCourseCode) {
        for (const dependent of dependentCourses) {
            const { data: updatedDependent, error: dependentUpdateError } = await supabase
                .from("student_courses")
                .update({ prerequisites: dependent.prerequisites })
                .eq("id", dependent.id)
                .eq("user_id", user.id)
                .select("id")
                .maybeSingle();

            if (dependentUpdateError || !updatedDependent) {
                return {
                    error: "Course was renamed, but some dependent prerequisites could not be updated.", values,
                };
            }
        }
    }

    // a status change updates the saved plan, and the student is shown the
    // updated plan (us-05)
    if (previousStatus && previousStatus !== status) {
        const change = await recalculateSavedPlan(
            supabase,
            user.id,
            courseCode.trim(),
            status
        );

        if (change) {
            redirect(`/plan?changed=${encodeURIComponent(change.course)}`);
        }
    }

    redirect("/courses");
}

export async function deleteCourse(courseId: string, confirmed: boolean = false): Promise<CourseActionState>  {
    const supabase = await createClient();
    const {data: { user }} = await supabase.auth.getUser();

    if (!user) {
        return {
            error: "You must be signed in to delete a course."
        };
    }

    if (!courseId || courseId.trim() === "") {
        return {
            error: "A course ID is required."
        };
    }

    const dependentCourses = await getAnyDependentCourses(courseId);

    if (dependentCourses === "not_found") {
        return {
            error: "Course not found."
        };
    }

    if (dependentCourses === null) {
        return {
            error: "There was an issue with verifying your dependencies. Please try again."
        };
    }

    if (dependentCourses.length > 0 && !confirmed) {
        return {
            error: `This course is required by the following course(s): ${dependentCourses.join(", ")}. Deleting it will also remove it from their prerequisite lists. Please confirm.`
        };
    }

     const { data: studentCourses, error: queryError } =
        await getStudentCoursesForPrerequisites(user.id);

    if (queryError || !studentCourses) {
        console.error("Failed to load courses: ", queryError);
        return {
            error: "There was an issue loading your courses. Please try again."
        };
    }

    const originalCourse = studentCourses.find(course => course.id === courseId); // stores the original course object by checking the courses of the student
    if(!originalCourse) {
        return {
            error: "Course not found."
        }
    }

    // gets the deleted course code to find it in other courses prereq lists
    const deletedCourseCode = normalizeCourseCode(originalCourse.course_code)
    const coursesToUpdate = studentCourses // gets a list of the courses that depended on the delete course and removes it from their prereq list
        .filter(course =>
            course.id !== courseId &&
            course.prerequisites.some(
                (prereq: string) => normalizeCourseCode(prereq) === deletedCourseCode
            )
        )
        .map(course => ({
            id: course.id,
            prerequisites: course.prerequisites.filter(
                (prereq: string) => normalizeCourseCode(prereq) !== deletedCourseCode
            )
        }));

    for (const course of coursesToUpdate) { // will remove the course to be deleted from any dependent courses prereq lists before actually deleting the course
        const { data: updatedCourse, error: updateError } = await supabase
            .from("student_courses")
            .update({ prerequisites: course.prerequisites })
            .eq("id", course.id)
            .eq("user_id", user.id)
            .select("id")
            .maybeSingle();

        if (updateError || !updatedCourse) {
            console.error("Failed to update dependent prerequisites", updateError)
            return {
                error: "Unable to update dependent prerequisites. Course was not deleted."
            };
        }
    }
    const { data, error } = await supabase // deletes the actual user specified course
        .from("student_courses")
        .delete()
        .eq("id", courseId)
        .eq("user_id", user.id)
        .select("id")
        .maybeSingle();

    if (error) {
        console.error("Failed to delete course:", error);
        return {
            error: "Unable to delete course. Please try again."
        };
    }

    if (!data) {
        return {
            error: "Course not found or you do not have permission to delete it."
        };
    }

    redirect("/courses");
}
