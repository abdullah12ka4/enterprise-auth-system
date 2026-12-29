import { baseApi } from "./base-api";

export type Row = { id: string; firstName: string; lastName: string | null; email: string; phoneNumber?: string | null; address?: string | null; city?: string | null; country?: string | null; createdAt: string; roles: string[]; roleIds: string[] };
export type Role = { id: string; name: string; description: string | null; type: "SYSTEM" | "CUSTOM"; permissions: string[] };
export type Permission = { id: string; resource: string; action: string; description: string | null };

export const adminApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    users: b.query<Row[], void>({ query: () => "/admin/users", providesTags: ["Admin"] }),
    catalog: b.query<{ roles: Role[]; permissions: Permission[] }, void>({ query: () => "/admin/roles", providesTags: ["Admin"] }),
    change: b.mutation<void, { url: string; method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: object }>({
      query: ({ url, ...rest }) => ({ url: `/admin/${url}`, ...rest }),
      invalidatesTags: ["Admin"],
    }),
  }),
});
export const { useUsersQuery, useCatalogQuery, useChangeMutation } = adminApi;
