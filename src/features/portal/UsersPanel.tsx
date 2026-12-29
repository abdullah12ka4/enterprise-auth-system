"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePermissions } from "@/features/auth/hooks/user-permission";
import { Row, useCatalogQuery, useUsersQuery } from "@/redux/queries/admin";
import { useAppSelector } from "@/redux/hooks";
import { formValues, input, useSave } from "./shared";

const FIELDS = ["firstName", "lastName", "email", "phoneNumber", "address", "city", "country"] as const;
const label = (f: string) => f.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toUpperCase());

export function UsersPanel() {
  const { hasPermission: can } = usePermissions();
  const myId = useAppSelector((s) => s.auth.user?.id);
  const { data = [], isLoading, isError } = useUsersQuery();
  const { data: catalog } = useCatalogQuery(undefined, { skip: !can("roles.read") });
  const { save, isLoading: saving } = useSave();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Row | "new" | null>(null);
  const user = open === "new" ? null : open;
  const shown = data.filter((u) => `${u.firstName} ${u.lastName ?? ""} ${u.email} ${u.roles}`.toLowerCase().includes(search.toLowerCase()));
  const editable = !user ? open === "new" : can("users.update") && user.id !== myId;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <Card><CardContent className="space-y-3">
        <div className="flex gap-2">
          <input className={input} placeholder="Search name, email or role" value={search} onChange={(e) => setSearch(e.target.value)} />
          {can("users.create") && <Button onClick={() => setOpen("new")}>Add user</Button>}
        </div>
        {isLoading && <p>Loading accounts…</p>}
        {isError && <p>Could not load accounts.</p>}
        <ul className="divide-y">
          {shown.map((u) => (
            <li key={u.id}>
              <button className="flex w-full flex-wrap justify-between gap-2 py-3 text-left" onClick={() => setOpen(u)}>
                <span><b>{u.firstName} {u.lastName}</b><br /><span className="text-sm text-muted-foreground">{u.email}</span></span>
                <span className="text-sm">{u.roles.join(", ") || "No role"}</span>
              </button>
            </li>
          ))}
        </ul>
      </CardContent></Card>

      {open && (
        <Card key={user?.id ?? "new"} className="h-fit"><CardContent className="space-y-4">
          <form className="space-y-2" onSubmit={async (e) => {
            e.preventDefault();
            const body = formValues(e.currentTarget);
            if (!user) { if (!body.lastName) delete body.lastName; }
            if (await save(user ? { url: `users/${user.id}`, method: "PATCH", body } : { url: "users", method: "POST", body })) setOpen(null);
          }}>
            {(user ? FIELDS : (["firstName", "lastName", "email"] as const)).map((f) => (
              <label key={f} className="block text-sm">{label(f)}
                <input className={input} name={f} defaultValue={user?.[f] ?? ""} readOnly={!editable} required={f === "firstName" || f === "email"} />
              </label>
            ))}
            {!user && <label className="block text-sm">Temporary password<input className={input} name="password" type="password" minLength={8} autoComplete="new-password" required /></label>}
            {editable && <Button type="submit" disabled={saving}>{user ? "Save changes" : "Create user"}</Button>}
          </form>

          {user && user.id !== myId && can("roles.assign") && catalog && (
            <form className="space-y-1" onSubmit={async (e) => {
              e.preventDefault();
              const ids = new FormData(e.currentTarget).getAll("role");
              if (await save({ url: `users/${user.id}/roles`, method: "PUT", body: { ids } })) setOpen(null);
            }}>
              <h3 className="font-medium">Roles</h3>
              {catalog.roles.map((r) => (
                <label key={r.id} className="flex gap-2 text-sm"><input type="checkbox" name="role" value={r.id} defaultChecked={user.roleIds.includes(r.id)} />{r.name}</label>
              ))}
              <Button type="submit" variant="outline" disabled={saving}>Assign roles</Button>
            </form>
          )}
          {user && user.id !== myId && can("users.delete") && (
            <Button variant="destructive" disabled={saving} onClick={async () => {
              if (confirm(`Delete ${user.email}? This cannot be undone.`) && (await save({ url: `users/${user.id}`, method: "DELETE" }))) setOpen(null);
            }}>Delete user</Button>
          )}
          <Button variant="ghost" onClick={() => setOpen(null)}>Close</Button>
        </CardContent></Card>
      )}
    </div>
  );
}
