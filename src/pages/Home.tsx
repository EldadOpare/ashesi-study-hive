import { Link } from "wouter";
import { ArrowRight, Radar, CalendarDays, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Radar,
    title: "Live availability",
    body: "See which classrooms, labs, and lounges are free right now, updated as reports come in.",
  },
  {
    icon: CalendarDays,
    title: "Browse the timetable",
    body: "Pick a room and see its whole week — find the gaps before you walk across campus.",
  },
  {
    icon: Upload,
    title: "Built on the real schedule",
    body: "Powered by the official Ashesi timetable, kept current by Registry each term.",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-[calc(100dvh-4rem)] grid md:grid-cols-[1.2fr_1fr] bg-background">
      {/* Cover image */}
      <div className="relative hidden md:block overflow-hidden">
        <img
          src="/campus.webp"
          alt="Ashesi University campus"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div
          className="absolute -bottom-px -left-px w-40 h-40 bg-primary"
          style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
          aria-hidden="true"
        />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="font-display text-2xl leading-tight">Every free room on campus,<br />one tap away.</p>
        </div>
      </div>

      {/* Welcome */}
      <div className="relative flex items-center justify-center px-6 py-16 md:py-8">
        <div className="w-full max-w-lg animate-in fade-in slide-in-from-bottom-2 duration-700">
          <h1 className="font-display text-4xl lg:text-5xl tracking-tight text-foreground leading-[1.15]">
            Stop wandering.
            <br />
            <span className="text-primary">Find a free space.</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-md leading-relaxed">
            Ashesi Study Hive tracks every classroom, lab, and lounge against the real timetable — so you know
            what's open before you get there.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-md text-base px-8 h-12">
              <Link href="/spaces">
                Find a Space <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-md text-base px-8 h-12">
              <Link href="/calendar">Browse Schedules</Link>
            </Button>
          </div>

          <div className="mt-14 grid gap-4">
            {FEATURES.map((f) => (
              <Card key={f.title} className="border-border/60 shadow-none">
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="shrink-0 rounded-lg bg-accent p-2 text-primary">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm text-foreground">{f.title}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{f.body}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-10 flex items-center gap-5 text-sm text-muted-foreground">
            <Link href="/faq" className="hover:text-primary transition-colors">
              Help &amp; FAQ
            </Link>
            <Link href="/login" className="text-muted-foreground/70 hover:text-primary transition-colors">
              Admin sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
