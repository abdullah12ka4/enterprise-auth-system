"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Building2, Globe, Hash, Mail, MapPin, Phone, User as UserIcon } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useNotification } from "@/components/Notification/NotificationProvider";
import { FormField } from "@/features/auth/components/FormField";
import { useGetMeQuery } from "@/redux/queries/auth";
import { useUpdateProfileMutation } from "@/redux/queries/profile";
import { getApiErrorMessage } from "@/lib/get-api-error";
import { AvatarUploader } from "./AvatarUploader";

const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);
const schema = z.object({
  firstName: text(50).min(1, "Enter your first name"),
  lastName: text(50),
  phoneNumber: z.string().trim().regex(/^(\+?[0-9 ()-]{7,20})?$/, "Enter a valid phone number"),
  gender: z.enum(["", "Male", "Female", "Other"]),
  address: text(255),
  city: text(100),
  country: text(100),
  zipCode: text(20),
});
type Values = z.infer<typeof schema>;

export function ProfileView() {
  const { data, isLoading, isError, refetch } = useGetMeQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const { notification } = useNotification();
  const user = data?.user;

  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<Values>({
    resolver: zodResolver(schema),
    // The form fills itself when the data arrives.
    values: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      phoneNumber: user?.phoneNumber ?? "",
      gender: user?.gender ?? "",
      address: user?.address ?? "",
      city: user?.city ?? "",
      country: user?.country ?? "",
      zipCode: user?.zipCode ?? "",
    },
    // A reload (for example after a picture upload) keeps unsaved typing.
    resetOptions: { keepDirtyValues: true },
  });

  if (isLoading) return <p className="p-8 text-center">Loading your profile...</p>;
  if (isError || !user) {
    return (
      <div className="p-8 text-center">
        <p className="mb-3">Your profile could not be loaded.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }

  const onSubmit = async (values: Values) => {
    try {
      await updateProfile(values).unwrap();
      notification.success({ title: "Profile updated", description: "Your changes are saved." });
    } catch (error) {
      notification.error({ title: "Update failed", description: getApiErrorMessage(error) });
    }
  };

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <header className="flex flex-col items-center gap-3 text-center">
        <AvatarUploader avatar={user.avatar} name={user.firstName} />
        <div>
          <h1 className="text-2xl font-semibold break-words">{fullName}</h1>
          <p className="text-sm break-all text-muted-foreground">{user.email}</p>
          <p className="text-sm text-muted-foreground">
            Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </p>
        </div>
      </header>

      <Card>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <h2 className="text-lg font-medium">Basic information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="First name" icon={UserIcon} error={errors.firstName?.message} {...register("firstName")} />
                <FormField label="Last name" icon={UserIcon} error={errors.lastName?.message} {...register("lastName")} />
                <FormField label="Email (cannot be changed here)" icon={Mail} name="email" value={user.email} readOnly />
                <FormField label="Phone" icon={Phone} type="tel" autoComplete="tel" error={errors.phoneNumber?.message} {...register("phoneNumber")} />
                <Field data-invalid={!!errors.gender}>
                  <FieldLabel htmlFor="gender">Gender</FieldLabel>
                  <select id="gender" className="h-9 rounded-md border border-input bg-background px-3 text-sm" {...register("gender")}>
                    <option value="">Not set</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.gender && <FieldError>{errors.gender.message}</FieldError>}
                </Field>
              </div>

              <h2 className="text-lg font-medium">Address (optional)</h2>
              <FormField label="Street address" icon={MapPin} autoComplete="street-address" error={errors.address?.message} {...register("address")} />
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="City" icon={Building2} error={errors.city?.message} {...register("city")} />
                <FormField label="Country" icon={Globe} error={errors.country?.message} {...register("country")} />
                <FormField label="Postal code" icon={Hash} error={errors.zipCode?.message} {...register("zipCode")} />
              </div>

              <Button type="submit" size="lg" className="w-full sm:w-auto sm:self-end" disabled={!isDirty || isSaving}>
                {isSaving ? "Updating..." : "Update profile"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
