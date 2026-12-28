
import { baseApi } from "../base-api";

import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  RefreshResponse,
  ProfileResponse,
  SessionsResponse,
  LogoutResponse,
  LogoutAllResponse,
} from "@/types/auth/auth.types";

const PREFIX = "/auth";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({

    // Register
    registerUser: builder.mutation<
      RegisterResponse,
      RegisterRequest
    >({
      query: (body) => ({
        url: `${PREFIX}/register`,
        method: "POST",
        body,
      }),
    }),

    // Login
    loginUser: builder.mutation<
      LoginResponse,
      LoginRequest
    >({
      query: (body) => ({
        url: `${PREFIX}/login`,
        method: "POST",
        body,
      }),
    }),

    // Refresh access token
    refreshToken: builder.mutation<
      RefreshResponse,
      void
    >({
      query: () => ({
        url: `${PREFIX}/refresh`,
        method: "POST",
      }),
    }),

    // Current authenticated user
    getMe: builder.query<ProfileResponse, void>({
      query: () => `${PREFIX}/me`,
      providesTags: ["User"],
    }),

    // Logout current device
    logout: builder.mutation<LogoutResponse, void>({
      query: () => ({
        url: `${PREFIX}/logout`,
        method: "POST",
      }),
    }),

    // Logout all devices
    logoutAll: builder.mutation<LogoutAllResponse, void>({
      query: () => ({
        url: `${PREFIX}/logout-all`,
        method: "POST",
      }),
      invalidatesTags: ["Session"],
    }),

    // Get active sessions
    getSessions: builder.query<SessionsResponse, void>({
      query: () => `${PREFIX}/sessions`,
      providesTags: ["Session"],
    }),

    // Revoke a particular session
    revokeSession: builder.mutation<
      LogoutResponse,
      string
    >({
      query: (sessionId) => ({
        url: `${PREFIX}/sessions/${sessionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Session"],
    }),

  }),

  overrideExisting: false,
});

export const {
  useRegisterUserMutation,
  useLoginUserMutation,
  useRefreshTokenMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useLogoutMutation,
  useLogoutAllMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
} = authApi;
