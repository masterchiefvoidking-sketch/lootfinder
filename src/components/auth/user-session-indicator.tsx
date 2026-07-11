"use client";

import { signOut, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function UserSessionIndicator() {
  const { data: session } = useSession();

  if (!session?.user) return null;

  return (
    <div className="flex items-center gap-2 px-4 py-2 border-t border-border text-xs">
      <span className="text-muted-foreground truncate flex-1">
        {session.user.email ?? session.user.name}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 text-xs"
        onClick={() => signOut({ callbackUrl: "/sign-in" })}
      >
        Sign out
      </Button>
    </div>
  );
}
