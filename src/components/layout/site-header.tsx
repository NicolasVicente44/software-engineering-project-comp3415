"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { breadcrumbsFor } from "@/components/layout/nav-items";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

// sticky top bar showing where you are; on phones it also opens the sidebar
// drawer (on larger screens the collapse button lives in the sidebar itself)
export function SiteHeader() {
  const crumbs = breadcrumbsFor(usePathname());

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-backdrop-filter:bg-background/60 md:px-6">
      <SidebarTrigger className="-ml-1 md:hidden" aria-label="Open sidebar" />
      <Separator orientation="vertical" className="mr-1 data-vertical:h-4 data-vertical:self-center md:hidden" />
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex items-center gap-1.5 text-sm">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <li key={crumb.title} className="flex min-w-0 items-center gap-1.5">
                {crumb.href && !last ? (
                  <Link href={crumb.href} className="text-muted-foreground transition-colors hover:text-foreground">
                    {crumb.title}
                  </Link>
                ) : (
                  <span className="truncate font-medium" aria-current={last ? "page" : undefined}>
                    {crumb.title}
                  </span>
                )}
                {!last && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />}
              </li>
            );
          })}
        </ol>
      </nav>
    </header>
  );
}
