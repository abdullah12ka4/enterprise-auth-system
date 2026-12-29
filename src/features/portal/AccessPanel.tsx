"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePermissions } from "@/features/auth/hooks/user-permission";
import { Role, useCatalogQuery } from "@/redux/queries/admin";
import { formValues, input, useSave } from "./shared";

export function AccessPanel() {
  const { hasPermission: can } = usePermissions();
  const { data } = useCatalogQuery();
  const { save } = useSave();
  if (!data) return <p>Loading roles…</p>;

  const roleForm = (role?: Role) => {
    const locked = role?.name === "SUPER_ADMIN" || !can(role ? "roles.update" : "roles.create");
    return (
      <Card key={role?.id ?? "new"}><CardContent>
        <form className="space-y-2" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const { name, description } = formValues(form);
          const ids = new FormData(form).getAll("perm");
          const ok = await save({ url: role ? `roles/${role.id}` : "roles", method: role ? "PUT" : "POST", body: { name, description, ids } });
          if (ok && !role) form.reset();
        }}>
          <input className={input} name="name" placeholder="NEW_ROLE_NAME" defaultValue={role?.name} readOnly={role?.type === "SYSTEM"} required />
          <input className={input} name="description" placeholder="Description" defaultValue={role?.description ?? ""} />
          <div className="grid grid-cols-2 gap-1">
            {data.permissions.map((p) => (
              <label key={p.id} className="flex gap-2 text-sm"><input type="checkbox" name="perm" value={p.id} disabled={locked} defaultChecked={role?.permissions.includes(p.id)} />{p.resource}.{p.action}</label>
            ))}
          </div>
          {!locked && <Button type="submit">{role ? "Save role" : "Add role"}</Button>}
          {role?.type === "CUSTOM" && can("roles.delete") && (
            <Button type="button" variant="ghost" onClick={() => confirm(`Delete role ${role.name}?`) && save({ url: `roles/${role.id}`, method: "DELETE" })}>Delete role</Button>
          )}
        </form>
      </CardContent></Card>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">{data.roles.map(roleForm)}{can("roles.create") && roleForm()}</div>
      {can("permissions.manage") && (
        <Card><CardContent className="space-y-2">
          <h2 className="font-medium">Permissions</h2>
          {[...data.permissions, null].map((p) => (
            <form key={p?.id ?? "new"} className="flex flex-wrap gap-2" onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              if ((await save({ url: p ? `permissions/${p.id}` : "permissions", method: p ? "PUT" : "POST", body: formValues(form) })) && !p) form.reset();
            }}>
              {(["resource", "action", "description"] as const).map((f) => (
                <input key={f} className={`${input} !w-40 grow`} name={f} placeholder={f} defaultValue={p?.[f] ?? ""} required={f !== "description"} />
              ))}
              <Button type="submit" variant="outline">{p ? "Save" : "Add"}</Button>
              {p && <Button type="button" variant="ghost" onClick={() => confirm(`Remove ${p.resource}.${p.action}?`) && save({ url: `permissions/${p.id}`, method: "DELETE" })}>Remove</Button>}
            </form>
          ))}
        </CardContent></Card>
      )}
    </div>
  );
}
