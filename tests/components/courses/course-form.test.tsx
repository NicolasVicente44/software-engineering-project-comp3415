import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CourseForm } from "@/components/courses/course-form";
import userEvent from "@testing-library/user-event";
import { CourseActionState } from "@/lib/courses/actions";
import type { ClassDay } from "@/types/course";


describe("CourseForm", () => {

    it("renders all the course fields and the submit button", () => {

        const action = vi.fn();
        render(<CourseForm action={action} />);

        expect(screen.getByLabelText("Course Name")).toBeInTheDocument();
        expect(screen.getByLabelText("Course Code")).toBeInTheDocument();
        expect(screen.getByLabelText("Credits")).toBeInTheDocument();
        expect(screen.getByLabelText("Status")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Add Course" })
        ).toBeInTheDocument();
    });

    it("allows the user to enter course information in the form", async () => {
        const action = vi.fn();
        render(<CourseForm action={action} />);

        await userEvent.type(
            screen.getByLabelText("Course Name"),
            "Software Engineering"
        );

        expect(screen.getByLabelText("Course Name")).toHaveValue("Software Engineering");

        await userEvent.type(
            screen.getByLabelText("Course Code"),
            "COMP-4312"
        );

        expect(screen.getByLabelText("Course Code")).toHaveValue("COMP-4312");

        await userEvent.type(
            screen.getByLabelText("Credits"),
            "1"
        );

        expect(screen.getByLabelText("Credits")).toHaveValue(1);

        await userEvent.click(
            screen.getByLabelText("Status"),
        );

        await userEvent.click(
            await screen.findByRole("option", {name: "Completed" })
        );

        expect(
            screen.getByLabelText("Status")
        ).toHaveTextContent("Completed");
    });

    it("submits the course information to the action", async() => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const action = vi.fn(async (previousState: CourseActionState, _formData: FormData) => ({}));
        render(<CourseForm action={action} />);

        await userEvent.type(
            screen.getByLabelText("Course Name"),
            "Software Engineering"
        );


        await userEvent.type(
            screen.getByLabelText("Course Code"),
            "COMP-4312"
        );

        await userEvent.type(
            screen.getByLabelText("Credits"),
            "1"
        );

        await userEvent.click(
            screen.getByLabelText("Status"),
        );

        await userEvent.click(
            await screen.findByRole("option", {name: "Completed" })
        );

        await userEvent.click(
            screen.getByRole("button", {name: "Add Course" })
        );

        expect(action).toHaveBeenCalled();
        const submittedData = action.mock.calls.at(-1)![1] as FormData;
        expect(submittedData.get("course_name")).toBe("Software Engineering");
        expect(submittedData.get("course_code")).toBe("COMP-4312");
        expect(submittedData.get("credits")).toBe("1");
        expect(submittedData.get("status")).toBe("completed");
    });
});

describe("CourseForm class times (issue #34)", () => {
    const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

    it("renders optional day checkboxes and time inputs, empty when adding", () => {
        render(<CourseForm action={vi.fn()} />);

        for (const day of DAYS) {
            expect(screen.getByRole("checkbox", { name: day })).not.toBeChecked();
        }
        expect(screen.getByLabelText("Start Time")).toHaveAttribute("type", "time");
        expect(screen.getByLabelText("Start Time")).toHaveValue("");
        expect(screen.getByLabelText("End Time")).toHaveAttribute("type", "time");
        expect(screen.getByLabelText("End Time")).toHaveValue("");
    });

    it("fills in the saved days and times when editing", () => {
        render(<CourseForm action={vi.fn()} course={{
            id: "course-123",
            course_name: "Software Engineering",
            course_code: "COMP-3415",
            credits: 0.5,
            status: "in_progress",
            class_days: ["TUE", "THU"],
            class_start: "10:00:00",
            class_end: "11:30:00",
        }} />);

        expect(screen.getByRole("checkbox", { name: "Tue" })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: "Thu" })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: "Mon" })).not.toBeChecked();
        expect(screen.getByLabelText("Start Time")).toHaveValue("10:00");
        expect(screen.getByLabelText("End Time")).toHaveValue("11:30");
    });

    it("submits the chosen days and times to the action", async () => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const action = vi.fn(async (previousState: CourseActionState, _formData: FormData) => ({}));
        render(<CourseForm action={action} />);

        await userEvent.click(screen.getByRole("checkbox", { name: "Mon" }));
        await userEvent.click(screen.getByRole("checkbox", { name: "Wed" }));
        await userEvent.type(screen.getByLabelText("Start Time"), "13:00");
        await userEvent.type(screen.getByLabelText("End Time"), "14:30");
        await userEvent.click(screen.getByRole("button", { name: "Add Course" }));

        const submittedData = action.mock.calls.at(-1)![1] as FormData;
        expect(submittedData.getAll("class_days")).toEqual(["MON", "WED"]);
        expect(submittedData.get("class_start")).toBe("13:00");
        expect(submittedData.get("class_end")).toBe("14:30");
    });

    it("keeps the ticked days and times after an error", async () => {
        const action = vi.fn(async (previousState: CourseActionState, formData: FormData) => ({
            error: `Attempt ${action.mock.calls.length}: end time must be after the start time.`,
            values: {
                class_days: formData.getAll("class_days") as ClassDay[],
                class_start: String(formData.get("class_start")),
                class_end: String(formData.get("class_end")),
            },
        }));
        render(<CourseForm action={action} />);
        const submit = () => userEvent.click(screen.getByRole("button", { name: "Add Course" }));

        await userEvent.click(screen.getByRole("checkbox", { name: "Mon" }));
        await userEvent.click(screen.getByRole("checkbox", { name: "Wed" }));
        await userEvent.type(screen.getByLabelText("Start Time"), "14:00");
        await userEvent.type(screen.getByLabelText("End Time"), "13:00");
        await submit();
        expect(await screen.findByText(/Attempt 1/)).toBeInTheDocument();

        expect(screen.getByRole("checkbox", { name: "Mon" })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: "Wed" })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: "Tue" })).not.toBeChecked();
        expect(screen.getByLabelText("Start Time")).toHaveValue("14:00");
        expect(screen.getByLabelText("End Time")).toHaveValue("13:00");

        // same values again, then a changed tick: what is shown is what gets sent
        await submit();
        expect(await screen.findByText(/Attempt 2/)).toBeInTheDocument();
        let submitted = action.mock.calls.at(-1)![1];
        expect(submitted.getAll("class_days")).toEqual(["MON", "WED"]);
        expect(submitted.get("class_start")).toBe("14:00");
        expect(submitted.get("class_end")).toBe("13:00");

        await userEvent.click(screen.getByRole("checkbox", { name: "Mon" }));
        await submit();
        expect(await screen.findByText(/Attempt 3/)).toBeInTheDocument();
        submitted = action.mock.calls.at(-1)![1];
        expect(submitted.getAll("class_days")).toEqual(["WED"]);
        expect(screen.getByRole("checkbox", { name: "Mon" })).not.toBeChecked();
        expect(screen.getByRole("checkbox", { name: "Wed" })).toBeChecked();
    });

    it("keeps the saved days when editing and an error has no class times", async () => {
        const action = vi.fn(async () => ({ error: "Course not found." }));
        render(<CourseForm action={action} course={{
            id: "course-123",
            course_name: "Software Engineering",
            course_code: "COMP-3415",
            credits: 0.5,
            status: "in_progress",
            class_days: ["TUE"],
            class_start: "10:00:00",
            class_end: "11:30:00",
        }} />);

        await userEvent.click(screen.getByRole("button", { name: "Update Course" }));
        expect(await screen.findByRole("alert")).toBeInTheDocument();

        expect(screen.getByRole("checkbox", { name: "Tue" })).toBeChecked();
        expect(screen.getByLabelText("Start Time")).toHaveValue("10:00");
    });

    it("shows a class time error like the other form errors", async () => {
        const action = vi.fn(async () => ({ error: "Class end time must be after the start time." }));
        render(<CourseForm action={action} />);

        await userEvent.click(screen.getByRole("button", { name: "Add Course" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Class end time must be after the start time."
        );
    });
});
