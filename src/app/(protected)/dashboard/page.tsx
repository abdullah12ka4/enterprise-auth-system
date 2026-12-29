"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AccessPanel } from "@/features/portal/AccessPanel";
import { UsersPanel } from "@/features/portal/UsersPanel";
import { useAppSelector } from "@/redux/hooks";

export default function Dashboard() {
  const user = useAppSelector((s) => s.auth.user);
  const [tab, setTab] = useState<"users" | "access">("users");
  if (!user?.roles) return null;

  const admin = user.roles.some((r) => r === "SUPER_ADMIN" || r === "ADMIN");
  const manager = !admin && user.roles.includes("MANAGER");
  const title = admin ? "Administrator portal" : manager ? "Manager portal" : "Customer portal";

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {admin && user.permissions.includes("roles.read") && (
        <div className="flex gap-2">
          <Button variant={tab === "users" ? "default" : "outline"} onClick={() => setTab("users")}>Accounts</Button>
          <Button variant={tab === "access" ? "default" : "outline"} onClick={() => setTab("access")}>Roles and permissions</Button>
        </div>
      )}
      {(admin || manager) && user.permissions.includes("users.read") ? (
        tab === "access" && admin ? <AccessPanel /> : <UsersPanel />
      ) : (
        <div className="space-y-3">
          <p>Signed in as {user.firstName} ({user.email}). Only you can edit your details here.</p>
          <Button asChild><Link href="/profile">View and edit my profile</Link></Button>
        </div>
      )}
    </main>
  );
}
