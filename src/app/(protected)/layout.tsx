"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAppSelector } from "@/redux/hooks";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const { isAuthenticated, initialized } =
    useAppSelector((state) => state.auth);

  const isAllowed = initialized && isAuthenticated;

  useEffect(() => {
    if (initialized && !isAuthenticated) {
      router.replace("/auth/login");
    }
  }, [initialized, isAuthenticated, router]);

  return (
    <>
      {!isAllowed && (
        <div className="flex min-h-screen items-center justify-center">
          Verifying authentication...
        </div>
      )}

      {/* Always rendered, so Next.js can validate the page */}
      <div hidden={!isAllowed}>{children}</div>
    </>
  );
}