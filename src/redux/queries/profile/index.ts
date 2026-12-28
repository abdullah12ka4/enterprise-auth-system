import { baseApi } from "../base-api";

export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    updateProfile: builder.mutation<{ message: string }, Record<string, string>>({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      invalidatesTags: ["User"], // reloads /auth/me
    }),
    uploadAvatar: builder.mutation<{ message: string }, Blob>({
      query: (blob) => {
        const body = new FormData();
        body.append("file", blob, "avatar.jpg");
        return { url: "/users/me/avatar", method: "POST", body };
      },
      invalidatesTags: ["User"],
    }),
  }),
});

export const { useUpdateProfileMutation, useUploadAvatarMutation } = profileApi;
