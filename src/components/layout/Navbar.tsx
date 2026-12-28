"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ModeToggle } from "../theme/mode-toggle";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { useAppSelector } from "@/redux/hooks";

export function Navbar() {
  const { isAuthenticated, initialized } = useAppSelector(
    (state) => state.auth,
  );

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="font-semibold">
          MyApp
        </Link>

        <div className="flex items-center gap-3">
          {initialized &&
            (isAuthenticated ? (
              <UserMenu />
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link href="/auth/login">Sign in</Link>
                </Button>
                <ModeToggle />
              </>
            ))}
        </div>
      </nav>
    </header>
  );
}
