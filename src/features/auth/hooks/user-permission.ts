import { useAppSelector } from "@/redux/hooks";

export function usePermissions() {
  const permissions = useAppSelector(
    (state) => state.auth.user?.permissions ?? [],
  );

  const hasPermission = (permission: string) => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (required: string[]) => {
    return required.some((permission) => permissions.includes(permission));
  };

  const hasAllPermissions = (required: string[]) => {
    return required.every((permission) => permissions.includes(permission));
  };

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}
