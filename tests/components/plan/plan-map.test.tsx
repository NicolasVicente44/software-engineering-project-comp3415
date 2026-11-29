import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PlanMap } from "@/components/plan/plan-map";

describe("PlanMap prerequisites", () => {
    it("shows an in-progress prerequisite as satisfied, not missing", async () => {
        render(
            <PlanMap
                terms={[{
                    term: 1,
                    courses: [{ code: "COMP-2000", name: "Course", credits: 0.5, status: "dropped", moved: false }],
                }]}
                prerequisites={{ "COMP-2000": ["COMP-1000", "COMP-1100", "COMP-1200"] }}
                outside={{
                    "COMP-1000": { name: null, status: "in_progress" },
                    "COMP-1100": { name: null, status: "completed" },
                }}
                creditLimit={2.5}
            />
        );

        await userEvent.click(screen.getByRole("button", { name: /COMP-2000/ }));

        const requires = (code: string) => within(screen.getByText(code, { selector: "aside span" }).closest("button")!);
        expect(requires("COMP-1000").getByText("In progress")).toBeInTheDocument();
        expect(requires("COMP-1100").getByText("Completed")).toBeInTheDocument();
        expect(requires("COMP-1200").getByText("Not in your courses")).toBeInTheDocument();
    });
});
