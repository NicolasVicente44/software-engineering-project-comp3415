import { describe, expect, it } from "vitest";
import { longestChain } from "@/lib/planner/plan-layout";

// COMP-1000 -> COMP-2000 -> COMP-3000, MATH-1000 on its own
const prereqs = {
    "COMP-1000": [],
    "COMP-2000": ["COMP-1000"],
    "COMP-3000": ["COMP-2000"],
    "MATH-1000": [],
};

describe("longestChain", () => {
    it("returns the longest prerequisite chain in the plan", () => {
        expect(longestChain(["COMP-1000", "COMP-2000", "COMP-3000", "MATH-1000"], prereqs)).toEqual([
            "COMP-1000",
            "COMP-2000",
            "COMP-3000",
        ]);
    });

    it("only follows prerequisites that are in the plan", () => {
        expect(longestChain(["COMP-2000", "COMP-3000"], prereqs)).toEqual(["COMP-2000", "COMP-3000"]);
    });

    it("returns nothing when no course depends on another", () => {
        expect(longestChain(["COMP-1000", "MATH-1000"], prereqs)).toEqual([]);
    });

    it("does not loop forever on circular prerequisites", () => {
        const circular = { A: ["B"], B: ["A"] };
        expect(longestChain(["A", "B"], circular).length).toBeLessThanOrEqual(3);
    });
});
