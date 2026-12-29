import { KeyRound, RefreshCw, UserRound, ShieldCheck, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { HomeActions } from "@/features/home/HomeAction";


const features: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: KeyRound,
    title: "Protected passwords",
    text: "Your password is stored only as a secure hash, never as plain text.",
  },
  {
    icon: RefreshCw,
    title: "Safe sessions",
    text: "Sign-in tokens are renewed automatically, and a reused token ends the session.",
  },
  {
    icon: UserRound,
    title: "Your profile",
    text: "Add a picture and keep your contact details up to date.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based access",
    text: "Every request is checked on the server against your current permissions.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4">
      <section className="glass my-10 space-y-6 rounded-3xl p-8 sm:p-14">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Clear access for every role
        </h1>
        <p className="text-lg text-muted-foreground">
          Administrators, managers and customers each get their own portal, showing only what they are allowed to see.
        </p>
        <HomeActions />
      </section>

      <section aria-label="Features" className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardContent className="space-y-3">
              <Icon className="size-6" aria-hidden />
              <h2 className="font-medium">{title}</h2>
              <p className="text-sm text-muted-foreground">{text}</p>
            </CardContent>
          </Card>
        ))}
      </section>
    </main>
  );
}