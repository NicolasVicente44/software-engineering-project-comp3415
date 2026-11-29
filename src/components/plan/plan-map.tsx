"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { ArrowRight, Check, GripVertical, Lock, MousePointerClick, RotateCcw, Waypoints, X } from "lucide-react";

import type { TermCourse } from "@/components/plan/term-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { longestChain } from "@/lib/planner/plan-layout";
import { cn } from "@/lib/utils";

export type PlanMapTerm = { term: number; courses: TermCourse[] };
export type OutsideCourse = { name: string | null; status: string };

type PlanMapProps = {
  terms: PlanMapTerm[];
  // prerequisites of each planned course (normalized codes)
  prerequisites: Record<string, string[]>;
  // courses referenced as prerequisites that are not in the plan
  outside: Record<string, OutsideCourse>;
  creditLimit: number;
};

type Edge = { from: string; to: string };
type Path = Edge & { d: string };
type Offset = { x: number; y: number };
type EdgeState = "idle" | "dim" | "before" | "after" | "chain";
type NodeState = "idle" | "dim" | "focus" | "before" | "after" | "chain";

const round = (value: number) => Number(value.toFixed(2));
const edgeKey = (edge: Edge) => `${edge.from}>${edge.to}`;

// line colours for each highlight state of the map
const EDGE_COLOR: Record<EdgeState, string> = {
  idle: "var(--color-muted-foreground)",
  dim: "var(--color-border)",
  before: "var(--color-sky-500)",
  after: "var(--color-violet-500)",
  chain: "var(--color-amber-500)",
};

// walk a graph from one course, collecting everything reachable
function reachable(start: string, next: Map<string, string[]>) {
  const seen = new Set<string>();
  const stack = [...(next.get(start) ?? [])];
  while (stack.length > 0) {
    const code = stack.pop()!;
    if (seen.has(code) || code === start) continue;
    seen.add(code);
    stack.push(...(next.get(code) ?? []));
  }
  return seen;
}

// interactive prerequisite map: terms as columns and a line from each prerequisite to
// the course that needs it. cards can be dragged anywhere to untangle the view (this
// only changes the picture, never the plan); selecting a course traces its whole chain.
export function PlanMap({ terms, prerequisites, outside, creditLimit }: PlanMapProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [showChain, setShowChain] = useState(false);
  // how far each card has been dragged from its spot in its term column
  const [offsets, setOffsets] = useState<Record<string, Offset>>({});
  const [paths, setPaths] = useState<Path[]>([]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLElement>());
  const frame = useRef<number | null>(null);

  const sensors = useSensors(
    // a short move starts a drag, so a plain click still selects the course
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // press and hold on touch screens, so swiping still scrolls the map
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } })
  );

  const { termOf, courseOf, codes, edges, requires, unlocks } = useMemo(() => {
    const termOf = new Map<string, number>();
    const courseOf = new Map<string, TermCourse>();
    for (const term of terms) {
      for (const course of term.courses) {
        termOf.set(course.code, term.term);
        courseOf.set(course.code, course);
      }
    }

    const edges: Edge[] = [];
    const requires = new Map<string, string[]>();
    const unlocks = new Map<string, string[]>();
    for (const code of termOf.keys()) {
      const planned = (prerequisites[code] ?? []).filter((pre) => termOf.has(pre));
      requires.set(code, planned);
      for (const pre of planned) {
        edges.push({ from: pre, to: code });
        unlocks.set(pre, [...(unlocks.get(pre) ?? []), code]);
      }
    }
    return { termOf, courseOf, codes: [...termOf.keys()], edges, requires, unlocks };
  }, [terms, prerequisites]);

  const chain = useMemo(() => (showChain ? longestChain(codes, prerequisites) : []), [showChain, codes, prerequisites]);
  const chainEdges = useMemo(
    () => new Set(chain.slice(1).map((code, index) => edgeKey({ from: chain[index], to: code }))),
    [chain]
  );

  const focus = dragging ?? hovered ?? selected;
  const trail = useMemo(() => {
    if (!focus) return null;
    return { before: reachable(focus, requires), after: reachable(focus, unlocks) };
  }, [focus, requires, unlocks]);

  const nodeState = (code: string): NodeState => {
    if (trail && focus) {
      if (code === focus) return "focus";
      if (trail.before.has(code)) return "before";
      if (trail.after.has(code)) return "after";
      return "dim";
    }
    if (chain.length > 0) return chain.includes(code) ? "chain" : "dim";
    return "idle";
  };

  const edgeState = (edge: Edge): EdgeState => {
    if (trail && focus) {
      const inBefore = (code: string) => code === focus || trail.before.has(code);
      const inAfter = (code: string) => code === focus || trail.after.has(code);
      if (inBefore(edge.from) && inBefore(edge.to)) return "before";
      if (inAfter(edge.from) && inAfter(edge.to)) return "after";
      return "dim";
    }
    if (chain.length > 0) return chainEdges.has(edgeKey(edge)) ? "chain" : "dim";
    return "idle";
  };

  // measure every card and draw a curve from prerequisite to course; the curve
  // leaves from whichever side faces the other card, so it still reads after a drag
  const measure = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const box = canvas.getBoundingClientRect();
    setPaths(
      edges.flatMap((edge) => {
        const from = nodeRefs.current.get(edge.from)?.getBoundingClientRect();
        const to = nodeRefs.current.get(edge.to)?.getBoundingClientRect();
        if (!from || !to) return [];
        const rightward = from.left + from.width / 2 <= to.left + to.width / 2;
        const x1 = (rightward ? from.right : from.left) - box.left;
        const y1 = from.top + from.height / 2 - box.top;
        const x2 = (rightward ? to.left : to.right) - box.left;
        const y2 = to.top + to.height / 2 - box.top;
        const bend = Math.max(24, Math.abs(x2 - x1) / 2) * (rightward ? 1 : -1);
        return [{ ...edge, d: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}` }];
      })
    );
  }, [edges]);

  const scheduleMeasure = useCallback(() => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      measure();
    });
  }, [measure]);

  useLayoutEffect(() => {
    measure();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(canvas);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  // redraw once React has applied a moved card's new position
  useLayoutEffect(() => {
    measure();
  }, [offsets, measure]);

  const onDragEnd = (event: DragEndEvent) => {
    const code = String(event.active.id);
    setDragging(null);
    setOffsets((current) => {
      const previous = current[code] ?? { x: 0, y: 0 };
      return { ...current, [code]: { x: previous.x + event.delta.x, y: previous.y + event.delta.y } };
    });
  };

  const moved = Object.keys(offsets).length > 0;
  const active = selected ? courseOf.get(selected) : undefined;
  const activeRequires = selected ? prerequisites[selected] ?? [] : [];
  const activeUnlocks = selected ? unlocks.get(selected) ?? [] : [];
  const downstream = selected ? reachable(selected, unlocks).size : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant={showChain ? "default" : "outline"}
          size="sm"
          aria-pressed={showChain}
          onClick={() => setShowChain((value) => !value)}
        >
          <Waypoints data-icon="inline-start" aria-hidden />
          Longest chain
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOffsets({})} disabled={!moved}>
          <RotateCcw data-icon="inline-start" aria-hidden />
          Reset layout
        </Button>
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1 rounded-xl border bg-muted/20">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-2.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MousePointerClick className="size-3.5" aria-hidden />
              Click to trace · drag to rearrange
            </span>
            <Legend color="bg-sky-500" label="Needed first" />
            <Legend color="bg-violet-500" label="Unlocks" />
            {showChain && <Legend color="bg-amber-500" label="Longest chain" />}
          </div>

          <div className="overflow-auto overscroll-contain" onScroll={scheduleMeasure}>
            <DndContext
              sensors={sensors}
              onDragStart={(event) => setDragging(String(event.active.id))}
              onDragMove={scheduleMeasure}
              onDragEnd={onDragEnd}
              onDragCancel={() => {
                setDragging(null);
                scheduleMeasure();
              }}
              // cards move freely; the scroll area should stay put while dragging
              autoScroll={false}
            >
              <div ref={canvasRef} className="relative flex min-h-96 w-max min-w-full gap-6 p-4 sm:gap-10">
                <svg aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-visible" width="100%" height="100%">
                  <defs>
                    {Object.entries(EDGE_COLOR).map(([id, color]) => (
                      <marker key={id} id={`arrow-${id}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                        <path d="M0,0 L8,4 L0,8 z" fill={color} />
                      </marker>
                    ))}
                  </defs>
                  {paths.map((path) => {
                    const state = edgeState(path);
                    const strong = state !== "idle" && state !== "dim";
                    return (
                      <path
                        key={edgeKey(path)}
                        d={path.d}
                        fill="none"
                        stroke={EDGE_COLOR[state]}
                        strokeWidth={strong ? 2 : 1.5}
                        opacity={state === "dim" ? 0.35 : 1}
                        markerEnd={`url(#arrow-${state})`}
                        className="transition-[stroke,opacity] duration-200"
                      />
                    );
                  })}
                </svg>

                {terms.map((term) => {
                  const used = round(term.courses.reduce((sum, course) => sum + course.credits, 0));
                  return (
                    <section key={term.term} aria-label={`Term ${term.term}`} className="relative flex w-52 shrink-0 flex-col gap-3 sm:w-56">
                      <header className="flex items-baseline justify-between gap-2 px-1">
                        <h3 className="text-sm font-semibold">Term {term.term}</h3>
                        <span className={cn("text-xs tabular-nums", used > creditLimit ? "text-destructive" : "text-muted-foreground")}>
                          {used}/{creditLimit} cr
                        </span>
                      </header>

                      {term.courses.length === 0 && (
                        <p className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                          No courses this term.
                        </p>
                      )}

                      {term.courses.map((course) => (
                        <CourseNode
                          key={course.code}
                          course={course}
                          offset={offsets[course.code]}
                          state={nodeState(course.code)}
                          selected={selected === course.code}
                          registerNode={(el) => {
                            if (el) nodeRefs.current.set(course.code, el);
                            else nodeRefs.current.delete(course.code);
                          }}
                          onSelect={() => setSelected(selected === course.code ? null : course.code)}
                          onHover={(on) => setHovered(on ? course.code : null)}
                        />
                      ))}
                    </section>
                  );
                })}
              </div>
            </DndContext>
          </div>
        </div>

        {/* details for the selected course; sits beside the map on extra-large screens */}
        <aside className="w-full shrink-0 rounded-xl border bg-card xl:sticky xl:top-20 xl:w-80" aria-live="polite">
          {active && selected ? (
            <div className="flex flex-col gap-4 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground">Term {termOf.get(selected)}</p>
                  <h3 className="text-base font-semibold">{active.code}</h3>
                  {active.name && <p className="text-sm text-muted-foreground">{active.name}</p>}
                </div>
                <Button variant="ghost" size="icon-sm" aria-label="Clear selection" onClick={() => setSelected(null)}>
                  <X />
                </Button>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg bg-muted/50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">Credits</dt>
                  <dd className="font-semibold tabular-nums">{active.credits}</dd>
                </div>
                <div className="rounded-lg bg-muted/50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">Unlocks</dt>
                  <dd className="font-semibold tabular-nums">{downstream} later</dd>
                </div>
              </dl>

              <div>
                <h4 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Requires</h4>
                {activeRequires.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No prerequisites.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {activeRequires.map((code) => {
                      const term = termOf.get(code);
                      const status = outside[code]?.status;
                      return (
                        <li key={code}>
                          <button
                            type="button"
                            disabled={term === undefined}
                            onClick={() => setSelected(code)}
                            className="flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm enabled:hover:bg-muted"
                          >
                            <span className="font-mono text-xs">{code}</span>
                            {term !== undefined ? (
                              <span className="text-xs text-sky-600 dark:text-sky-400">Term {term}</span>
                            ) : status === "completed" ? (
                              <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                <Check className="size-3" aria-hidden /> Completed
                              </span>
                            ) : status === "in_progress" ? (
                              <span className="flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400">
                                <Check className="size-3" aria-hidden /> In progress
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Lock className="size-3" aria-hidden /> Not in your courses
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Needed for</h4>
                {activeUnlocks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nothing later in your plan depends on it.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {activeUnlocks.map((code) => (
                      <li key={code}>
                        <button
                          type="button"
                          onClick={() => setSelected(code)}
                          className="flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm hover:bg-muted"
                        >
                          <span className="font-mono text-xs">{code}</span>
                          <span className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400">
                            Term {termOf.get(code)} <ArrowRight className="size-3" aria-hidden />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <MousePointerClick className="size-5 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">No course selected</p>
              <p className="text-xs text-muted-foreground">
                Click a course to see what it needs and unlocks. Drag cards around to untangle the map.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden className={cn("h-0.5 w-4 rounded", color)} />
      {label}
    </span>
  );
}

const NODE_STYLES: Record<NodeState, string> = {
  idle: "",
  dim: "opacity-40",
  focus: "border-foreground ring-2 ring-foreground/15",
  before: "border-sky-500/70 bg-sky-50 dark:bg-sky-950/40",
  after: "border-violet-500/70 bg-violet-50 dark:bg-violet-950/40",
  chain: "border-amber-500/80 bg-amber-50 dark:bg-amber-950/40",
};

// a course card that can be dragged anywhere on the map
function CourseNode({
  course,
  offset,
  state,
  selected,
  registerNode,
  onSelect,
  onHover,
}: {
  course: TermCourse;
  offset?: Offset;
  state: NodeState;
  selected: boolean;
  registerNode: (el: HTMLElement | null) => void;
  onSelect: () => void;
  onHover: (on: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: course.code });
  const x = (offset?.x ?? 0) + (transform?.x ?? 0);
  const y = (offset?.y ?? 0) + (transform?.y ?? 0);

  return (
    <button
      type="button"
      ref={(el) => {
        setNodeRef(el);
        registerNode(el);
      }}
      {...listeners}
      {...attributes}
      // keep the button's own semantics; dnd-kit's role would hide the pressed state
      role={undefined}
      aria-roledescription="draggable course"
      aria-pressed={selected}
      onClick={onSelect}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      // only keyboard focus traces the path; a mouse click leaves focus behind
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && onHover(true)}
      onBlur={() => onHover(false)}
      style={x || y ? { transform: `translate3d(${x}px, ${y}px, 0)` } : undefined}
      className={cn(
        "group/node relative z-10 cursor-grab touch-manipulation rounded-lg border bg-card px-3 py-2.5 text-left shadow-xs transition-[opacity,border-color,background-color,box-shadow] duration-200 outline-none select-none",
        "hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring",
        NODE_STYLES[state],
        selected && "ring-2 ring-foreground/30",
        isDragging && "z-50 cursor-grabbing opacity-100 shadow-lg ring-2 ring-foreground/20"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1">
          <GripVertical className="-ml-1.5 size-3.5 text-muted-foreground/60 group-hover/node:text-muted-foreground" aria-hidden />
          <span className="font-mono text-xs font-semibold">{course.code}</span>
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">{course.credits} cr</span>
      </div>
      {course.name && <p className="mt-0.5 truncate pl-3.5 text-xs text-muted-foreground">{course.name}</p>}
      {(course.status === "failed" || course.status === "dropped" || course.moved) && (
        <div className="mt-1.5 flex flex-wrap gap-1 pl-3.5">
          {course.status === "failed" && <Badge variant="destructive">Retake</Badge>}
          {course.status === "dropped" && <Badge variant="secondary">Retake</Badge>}
          {course.moved && <Badge variant="outline">Moved</Badge>}
        </div>
      )}
    </button>
  );
}
