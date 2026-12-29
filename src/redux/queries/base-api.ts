import {
  createApi,
  fetchBaseQuery,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { Mutex } from "async-mutex";
import { RootState } from "../store";
import { clearCredentials, setAccessToken } from "../slice/auth-slice";

const mutex = new Mutex();
const rawBaseQuery = fetchBaseQuery({
  baseUrl: (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/+$/, ""),
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return headers;
  },
});
const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  // Wait for another request's refresh to finish.
  await mutex.waitForUnlock();
  let result = await rawBaseQuery(args, api, extraOptions);

  // A 401 from login or register means wrong details, not an expired token.
  const url = typeof args === "string" ? args : args.url;
  const isPublic = url === "/auth/login" || url === "/auth/register";

  if (result.error?.status === 401 && !isPublic) {
    // If another request is refreshing, wait instead of
    // creating another refresh request.
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();

      try {
        // Refresh the access token using the HttpOnly cookie.
        const refresh = async () =>
          rawBaseQuery(
            {
              url: "/auth/refresh",
              method: "POST",
            },
            api,
            extraOptions,
          );

        // The mutex covers this tab only. The browser lock covers all tabs.
        const refreshResult = navigator.locks
          ? await navigator.locks.request("auth-refresh", refresh)
          : await refresh();

        if (refreshResult.data) {
          const data = refreshResult.data as {
            accessToken: string;
          };

          api.dispatch(setAccessToken(data.accessToken));

          // Retry the original request.
          result = await rawBaseQuery(args, api, extraOptions);
        } else if (refreshResult.error?.status === 401) {
          // Log out only when the server rejects the session.
          api.dispatch(clearCredentials());
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();

      // Retry with the token obtained by the other request.
      if ((api.getState() as RootState).auth.accessToken) {
        result = await rawBaseQuery(args, api, extraOptions);
      }
    }
  }

  return result;
};

// Create one shared API configuration for the entire application.
export const baseApi = createApi({
  // Unique name used to identify this API reducer in Redux.
  reducerPath: "api",

  // Shared configuration for all API requests.
  baseQuery: baseQueryWithReauth,

  tagTypes: ["Auth", "User", "Session", "Admin"],

  endpoints: () => ({}),
});
