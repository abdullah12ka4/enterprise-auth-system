"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { InputGroupButton } from "@/components/ui/input-group";
import { AuthCardShell } from "@/features/auth/components/AuthCardShell";
import { getApiErrorMessage } from "@/lib/get-api-error";
import { FormField } from "@/features/auth/components/FormField";
import { useRegisterUserMutation } from "@/redux/queries/auth";
import { useNotification } from "@/components/Notification/NotificationProvider";
import { registerSchema, RegisterValues } from "@/features/auth/schemas/auth-schema";

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { notification } = useNotification();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });

  const [registerUser, { isLoading }] = useRegisterUserMutation();
  const isBusy = isSubmitting || isLoading;

  const onSubmit = async (values: RegisterValues) => {
    try {
      const response = await registerUser(values).unwrap();
      notification.success({
        title: "Account created",
        description: response.message || "User registered successfully.",
      });
      router.push("/auth/login");
    } catch (error) {
      notification.error({
        title: "Registration failed",
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <AuthCardShell
      title="Create your account"
      description="Enter your details to get started."
      footerText="Already have an account?"
      footerLinkLabel="Sign in"
      footerHref="/auth/login"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="First name"
              icon={User}
              autoComplete="given-name"
              error={errors.firstName?.message}
              {...register("firstName")}
            />
            <FormField
              label="Last name"
              icon={User}
              autoComplete="family-name"
              placeholder="Optional"
              error={errors.lastName?.message}
              {...register("lastName")}
            />
          </div>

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
            autoComplete="new-password"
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
              {isBusy ? "Creating account..." : "Create account"}
              <ArrowRight aria-hidden />
            </Button>
          </motion.div>
        </FieldGroup>
      </form>
    </AuthCardShell>
  );
}