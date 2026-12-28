import { baseApi } from "../base-api";

export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    updateProfile: builder.mutation<{ message: string }, Record<string, string>>({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      invalidatesTags: ["User"], // reloads /auth/me
    }),
    uploadAvatar: builder.mutation<{ message: string; avatar: string }, Blob>({
      query: (blob) => {
        const body = new FormData();
        const filename = blob.type === "image/webp" ? "avatar.webp" : "avatar.jpg";
        body.append("file", blob, filename);
        return { url: "/users/me/avatar", method: "POST", body };
      },
      invalidatesTags: ["User"],
    }),
  }),
});

export const { useUpdateProfileMutation, useUploadAvatarMutation } = profileApi;
