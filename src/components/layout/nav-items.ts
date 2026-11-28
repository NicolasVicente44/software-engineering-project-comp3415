import {
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  Route,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

// main routes shown in the sidebar
export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Courses", href: "/courses", icon: BookOpen },
  { title: "My Plan", href: "/plan", icon: Route },
  { title: "Calendar", href: "/calendar", icon: CalendarDays },
];

export const ACCOUNT_ITEMS: NavItem[] = [
  { title: "Profile", href: "/profile", icon: UserRound },
];

const matches = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

export function isActivePath(pathname: string, href: string) {
  return matches(pathname, href);
}

// breadcrumb trail for the header, e.g. /courses/add -> Courses / Add course
export function breadcrumbsFor(pathname: string): { title: string; href?: string }[] {
  const item = [...NAV_ITEMS, ...ACCOUNT_ITEMS].find((nav) => matches(pathname, nav.href));
  if (!item) return [{ title: "Grad Path" }];

  if (pathname === "/courses/add") {
    return [{ title: item.title, href: item.href }, { title: "Add course" }];
  }
  if (/^\/courses\/[^/]+\/edit$/.test(pathname)) {
    return [{ title: item.title, href: item.href }, { title: "Edit course" }];
  }
  return [{ title: item.title }];
}
