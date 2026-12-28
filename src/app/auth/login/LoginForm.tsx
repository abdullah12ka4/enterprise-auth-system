"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { InputGroupButton } from "@/components/ui/input-group";
import { useLoginUserMutation } from "@/redux/queries/auth";
import { useNotification } from "@/components/Notification/NotificationProvider";
import { AuthCardShell } from "@/features/auth/components/AuthCardShell";
import { getApiErrorMessage } from "@/lib/get-api-error";
import { FormField } from "@/features/auth/components/FormField";
import { loginSchema, LoginValues } from "@/features/auth/schemas/auth-schema";
import { useDispatch } from "react-redux";
import { setCredentials } from "@/redux/slice/auth-slice";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { notification } = useNotification();
  const dispatch = useDispatch();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const [loginUser, { isLoading }] = useLoginUserMutation();
  const isBusy = isSubmitting || isLoading;

  const onSubmit = async (values: LoginValues) => {
    try {
      const response = await loginUser(values).unwrap();
      dispatch(
        setCredentials({
          accessToken: response.accessToken,
          user: response.user,
          sessionId: response.session.id,
        }),
      );

      notification.success({
        title: "Signed in",
        description: response.message || "Welcome back.",
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      notification.error({
        title: "Sign in failed",
        description: getApiErrorMessage(error, "Invalid email or password."),
      });
    }
  };

  return (
    <AuthCardShell
      title="Welcome back"
      description="Sign in with your email and password."
      footerText="New here?"
      footerLinkLabel="Create account"
      footerHref="/auth/register"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormField
            label="Email"
            icon={Mail}
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <FormField
            label="Password"
            icon={Lock}
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
            action={
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            }
          />

          <motion.div className="grid" whileTap={{ scale: 0.98 }}>
            <Button type="submit" size="lg" disabled={isBusy}>
              {isBusy ? "Signing in..." : "Sign in"}
              <ArrowRight aria-hidden />
            </Button>
          </motion.div>
        </FieldGroup>
      </form>
    </AuthCardShell>
  );
}
