"use client";

import { AuthGuard } from "@/components/auth-guard";
import { TimezoneSync } from "@/components/timezone-sync";

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  // Two-pane shell: sidebar + main only (no top AppHeader). h-screen clamps
  // the surface to the viewport so the room list / timeline scroll inside.
  return (
    <AuthGuard>
      <TimezoneSync />
      <div className="flex h-screen overflow-hidden">{children}</div>
    </AuthGuard>
  );
}
