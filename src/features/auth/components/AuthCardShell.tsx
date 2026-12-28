"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardShellProps {
  title: string;
  description: string;
  footerText: string;
  footerLinkLabel: string;
  footerHref: "/auth/login" | "/auth/register";
  children: ReactNode;
}

export function AuthCardShell({
  title,
  description,
  footerText,
  footerLinkLabel,
  footerHref,
  children,
}: AuthCardShellProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-[calc(100vh-3.5rem)] place-items-center bg-background p-6">
        <motion.main
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>{children}</CardContent>
            <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">
              {footerText}{" "}
              <Link
                href={footerHref}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {footerLinkLabel}
              </Link>
            </CardFooter>
          </Card>
        </motion.main>
      </div>
    </MotionConfig>
  );
}