import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email")
  .max(254, "Email is too long");

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use 128 characters or fewer");

// Same rules as RegisterUserDto
export const registerSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Enter your first name")
    .max(50, "Use 50 characters or fewer"),
  lastName: z.string().trim().max(50, "Use 50 characters or fewer"),
  email: emailField,
  password: passwordField,
});

// Only validate fields present on the login form
export const loginSchema = registerSchema.pick({
  email: true,
  password: true,
});

export type AuthValues = z.infer<typeof registerSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;