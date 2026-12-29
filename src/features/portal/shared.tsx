"use client";
import { useChangeMutation } from "@/redux/queries/admin";
import { useNotification } from "@/components/Notification/NotificationProvider";
import { getApiErrorMessage } from "@/lib/get-api-error";

export const input = "w-full rounded-lg border bg-background/60 px-3 py-2 text-sm";

export function useSave() {
  const [change, { isLoading }] = useChangeMutation();
  const { notification } = useNotification();
  const save = async (args: Parameters<typeof change>[0]) => {
    try {
      await change(args).unwrap();
      notification.success({ title: "Saved", description: "Your change was applied." });
      return true;
    } catch (e) {
      notification.error({ title: "Not saved", description: getApiErrorMessage(e) });
      return false;
    }
  };
  return { save, isLoading };
}

export const formValues = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;
