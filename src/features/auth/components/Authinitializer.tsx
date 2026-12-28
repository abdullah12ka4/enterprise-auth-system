
"use client";

import { useEffect } from "react";
import { useGetMeQuery } from "@/redux/queries/auth";
import { useAppDispatch } from "@/redux/hooks";

import {
  setUser,
  setInitialized,
  clearCredentials,
} from "@/redux/slice/auth-slice";

export function AuthInitializer({
  children,
}: {
  children: React.ReactNode;
}) {
  const dispatch = useAppDispatch();

  const { data, isSuccess, isError } = useGetMeQuery();

  useEffect(() => {
    if (isSuccess && data) {
      dispatch(setUser(data.user));
    }

    if (isError) {
      dispatch(clearCredentials());
    }

    if (isSuccess || isError) {
      dispatch(setInitialized());
    }
  }, [isSuccess, isError, data, dispatch]);

  return children;
}
