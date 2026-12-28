
"use client";

import { useRouter } from "next/navigation";

import { useAppDispatch } from "@/redux/hooks";

import { clearCredentials } from "@/redux/slice/auth-slice";

import { useLogoutMutation } from "@/redux/queries/auth";

import { baseApi } from "@/redux/queries/base-api";

export function useLogout() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const [logoutRequest, { isLoading }] = useLogoutMutation();

  const logout = async () => {
    try {
      await logoutRequest().unwrap();
    } catch {
      // Still sign out on this screen if the server cannot be reached.
    } finally {
      // Remove the access token and user from frontend memory.
      dispatch(clearCredentials());
      // Remove cached data belonging to this user.
      dispatch(baseApi.util.resetApiState());

      router.replace("/auth/login");
    }
  };

  return {
    logout,
    isLoading,
  };
}
