"use client";

import { LayoutGrid, Waypoints } from "lucide-react";

import { PlanMap, type OutsideCourse, type PlanMapTerm } from "@/components/plan/plan-map";
import { TermCard } from "@/components/plan/term-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type PlanViewsProps = {
  terms: PlanMapTerm[];
  prerequisites: Record<string, string[]>;
  outside: Record<string, OutsideCourse>;
  creditLimit: number;
};

// switch between the term board and the interactive prerequisite map
export function PlanViews({ terms, prerequisites, outside, creditLimit }: PlanViewsProps) {
  return (
    <Tabs defaultValue="board" className="gap-4">
      <TabsList aria-label="Plan view" className="self-start">
        <TabsTrigger value="board" className="px-3">
          <LayoutGrid aria-hidden />
          Board
        </TabsTrigger>
        <TabsTrigger value="map" className="px-3">
          <Waypoints aria-hidden />
          Interactive map
        </TabsTrigger>
      </TabsList>

      <TabsContent value="board">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {terms.map((term) => (
            <TermCard key={term.term} term={term.term} courses={term.courses} creditLimit={creditLimit} />
          ))}
        </div>
      </TabsContent>

      <TabsContent value="map">
        <PlanMap terms={terms} prerequisites={prerequisites} outside={outside} creditLimit={creditLimit} />
      </TabsContent>
    </Tabs>
  );
}
