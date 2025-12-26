import { Menu, Package2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? "ME";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden rounded-md border border-border p-2"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-lg font-semibold">
              <Package2 className="h-5 w-5 text-primary" />
              Material Tracker
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-sm text-muted-foreground md:block">
              <div className="font-medium text-foreground">{user?.email}</div>
              <div className="text-xs">Construction Ops</div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {initials}
            </div>
            <Button variant="outline" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row">
        <nav
          className={cn(
            "rounded-xl border border-border bg-card/80 p-4 shadow-sm md:sticky md:top-4 md:h-min md:min-w-[240px]",
            sidebarOpen ? "block" : "hidden md:block"
          )}
        >
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Navigation
          </p>
          <ul className="mt-3 space-y-2 text-sm font-medium">
            <li>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => setSidebarOpen(false)}
              >
                Material Requests
              </Button>
            </li>
          </ul>
        </nav>
        <main className="flex-1 space-y-6 pb-12">{children}</main>
      </div>
    </div>
  );
}
