"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/redux/hooks";

export function HomeActions() {
  const { isAuthenticated, initialized, user } = useAppSelector((state) => state.auth);

  // Keeps the space while the session is checked, so the page does not jump.
  if (!initialized) return <div className="h-10" />;

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {isAuthenticated ? (
        <>
          <Button size="lg" asChild>
            <Link href="/dashboard">
              {user?.firstName ? `Continue as ${user.firstName}` : "Open dashboard"}
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/profile">Edit profile</Link>
          </Button>
        </>
      ) : (
        <>
          <Button size="lg" asChild>
            <Link href="/auth/register">Create account</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/auth/login">Sign in</Link>
          </Button>
        </>
      )}
    </div>
  );
}