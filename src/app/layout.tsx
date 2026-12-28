import type { Metadata } from "next";
import { Suspense } from "react";

import "@fontsource-variable/inter";
import "./globals.css";

import { Navbar } from "@/components/layout/Navbar";
import { ThemeProvider } from "@/components/theme/theme-provider";
import StoreProvider from "@/redux/StoreProvider";
import { NotificationProvider } from "@/components/Notification/NotificationProvider";
import { AuthInitializer } from "@/features/auth/components/Authinitializer";

export const metadata: Metadata = {
  title: "Secure Auth System",
  description: "Auth System - secure",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased font-sans"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Suspense fallback={null}>
            <StoreProvider>
              <NotificationProvider>
                <AuthInitializer>
                <Navbar />
                {children}
                </AuthInitializer>
              </NotificationProvider>
            </StoreProvider>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
