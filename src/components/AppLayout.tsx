import { useRef } from "react";
import {
  ActivityIcon,
  FileTextIcon,
  HouseIcon,
  SquareCheckIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "@/features/profile/useProfile";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", label: "Dashboard", icon: HouseIcon },
  { to: "/manuscripts", label: "Manuscripts", icon: FileTextIcon },
  { to: "/reports", label: "Reports", icon: ActivityIcon },
  { to: "/forms", label: "Forms", icon: SquareCheckIcon },
  { to: "/users", label: "Users", icon: UsersIcon },
  { to: "/profile", label: "My profile", icon: UserIcon },
];

function ProfileSummary() {
  const { data, isError } = useProfile();

  return (
    <div className="flex min-h-14 items-center gap-3">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-muted-foreground">
        <UserIcon aria-hidden className="size-7" />
      </span>
      {data ? (
        <div className="min-w-0 wrap-anywhere">
          <p className="font-medium">{data.name}</p>
          <p className="text-sm">{data.role}</p>
        </div>
      ) : isError ? (
        <p className="text-sm">Profile unavailable</p>
      ) : (
        <div className="space-y-2">
          <span className="sr-only">Loading profile</span>
          <Skeleton className="h-4 w-24 bg-white/30" />
          <Skeleton className="h-3 w-14 bg-white/30" />
        </div>
      )}
    </div>
  );
}

export function AppLayout() {
  const mainRef = useRef<HTMLElement>(null);

  return (
    <div className="flex min-h-screen">
      <a
        href="#main"
        onClick={(event) => {
          // Move focus without adding "#main" to the URL and history.
          event.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only z-10 rounded-md bg-card font-medium text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>
      <aside className="sticky top-0 h-screen w-66 shrink-0 overflow-y-auto bg-sidebar p-7 text-sidebar-foreground [--ring:var(--sidebar-ring)]">
        <ProfileSummary />
        <nav aria-label="Main" className="mt-8">
          <ul className="space-y-1">
            {links.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    cn(
                      "flex h-12 items-center gap-4 rounded-md px-5 font-medium hover:bg-sidebar-accent/60",
                      isActive &&
                        "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent",
                    )
                  }
                >
                  <Icon aria-hidden className="size-5.5" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="min-w-0 flex-1 p-9"
      >
        <Outlet />
      </main>
    </div>
  );
}
