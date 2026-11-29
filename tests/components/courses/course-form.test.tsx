import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CourseForm } from "@/components/courses/course-form";
import userEvent from "@testing-library/user-event";
import { CourseActionState } from "@/lib/courses/actions";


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

    it("submits the days shown as ticked after an error", async () => {
        const action = vi.fn(async (previousState: CourseActionState, formData: FormData) => ({
            error: `days: ${formData.getAll("class_days").join(",")}`,
        }));
        render(<CourseForm action={action} />);
        const submit = screen.getByRole("button", { name: "Add Course" });

        await userEvent.click(screen.getByRole("checkbox", { name: "Mon" }));
        await userEvent.click(submit);
        expect(await screen.findByText("days: MON")).toBeInTheDocument();

        // the form resets after a submit, so the tick has to go with it
        expect(screen.getByRole("checkbox", { name: "Mon" })).not.toBeChecked();

        await userEvent.click(screen.getByRole("checkbox", { name: "Mon" }));
        await userEvent.click(submit);
        expect(action.mock.calls.at(-1)![1].getAll("class_days")).toEqual(["MON"]);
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
