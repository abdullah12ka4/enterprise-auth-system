"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig, motion } from "framer-motion";
import { ArrowLeft, Compass, Home, LifeBuoy, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface NotFoundViewProps {
  title?: string;
  description?: string;
  homeHref?: string;
  supportHref?: string;
}

export function NotFoundView({
  title = "Page not found",
  description = "The page you requested may have moved, been removed, or you do not have access to this route.",
  homeHref = "/dashboard",
}: NotFoundViewProps) {
  const router = useRouter();

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative flex min-h-[calc(100vh-3.5rem)] items-center justify-center overflow-hidden bg-background px-6 py-12 text-foreground">
        {/* Subtle theme-aware grid & radial glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.10),transparent_60%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.35)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.35)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_78%)]"
        />

        <motion.div
          className="relative z-10 w-full max-w-lg"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card className="border-border/80 bg-card/95 shadow-lg backdrop-blur-sm">
            <CardHeader className="items-center space-y-3 text-center">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.08, duration: 0.3 }}
                className="flex items-center gap-2 rounded-full border bg-muted/60 px-3.5 py-1 text-xs font-medium tracking-wide text-muted-foreground"
              >
                <Compass className="h-3.5 w-3.5 text-primary" aria-hidden />
                <span>Error 404</span>
              </motion.div>

              <div className="select-none bg-gradient-to-b from-foreground to-muted-foreground/60 bg-clip-text text-6xl font-bold tracking-tight text-transparent sm:text-7xl">
                404
              </div>

              <CardTitle className="text-2xl font-semibold tracking-tight">
                {title}
              </CardTitle>
              <CardDescription className="max-w-md text-sm leading-relaxed">
                {description}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <motion.div className="grid sm:inline-grid" whileTap={{ scale: 0.98 }}>
                  <Button asChild size="lg">
                    <Link href={homeHref}>
                      <Home className="mr-2 h-4 w-4" aria-hidden />
                      Go to dashboard
                    </Link>
                  </Button>
                </motion.div>

                <motion.div className="grid sm:inline-grid" whileTap={{ scale: 0.98 }}>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => router.back()}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
                    Go back
                  </Button>
                </motion.div>
              </div>
            </CardContent>

            <CardFooter className="flex-wrap justify-center gap-x-5 gap-y-2 border-t bg-muted/30 py-4 text-xs text-muted-foreground">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <Search className="h-3.5 w-3.5" aria-hidden />
                Home page
              </Link>
              {/* <Link
                href={supportHref}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <LifeBuoy className="h-3.5 w-3.5" aria-hidden />
                Contact support
              </Link> */}
            </CardFooter>
          </Card>
        </motion.div>
      </main>
    </MotionConfig>
  );
}