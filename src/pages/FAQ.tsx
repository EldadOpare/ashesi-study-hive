import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const FAQS = [
  {
    q: "How does Study Hive know if a room is free?",
    a: "It cross-references the official Ashesi timetable (classes and exams) with the current time. If no class is scheduled in a room right now, it shows as Free. Lounges and other informal study spaces never appear in the timetable, so they default to Free unless someone reports them busy.",
  },
  {
    q: "A room says 'Free' but it's actually full — what do I do?",
    a: "Open the room's card on the Find a Space page and report its status. That update shows up for everyone else in real time, for the rest of the day.",
  },
  {
    q: "Can I reserve a room ahead of time?",
    a: "Not yet — Study Hive currently shows live and scheduled availability rather than taking reservations. Think of it as a live map of what's open, not a booking system.",
  },
  {
    q: "What does 'Ending soon' mean?",
    a: "The room is free right now, but a class starts there within the next 15 minutes — useful if you need somewhere for a quick chat, not a long session.",
  },
  {
    q: "How often is the timetable updated?",
    a: "Whenever Registry uploads a new schedule export through the Admin panel. Spring, Fall, and exam-period timetables are typically loaded once at the start of each term.",
  },
  {
    q: "I'm missing a room, or a room's building/type is wrong — who do I tell?",
    a: "Reach out to an admin with the room name as it appears on the timetable. They can add or correct it from the Admin panel's Manage Spaces tab.",
  },
  {
    q: "Who built this?",
    a: "Ashesi Study Hive is a student project by GDG Ashesi, built on the real Fall 2026 timetable so it's useful from day one.",
  },
];

export default function FAQ() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl md:text-4xl text-foreground mb-3">Help &amp; FAQ</h1>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          Answers to common questions about finding a free space on campus.
        </p>
      </div>

      <Accordion type="single" collapsible className="rounded-xl border border-border bg-card px-5">
        {FAQS.map((item) => (
          <AccordionItem key={item.q} value={item.q}>
            <AccordionTrigger>{item.q}</AccordionTrigger>
            <AccordionContent>{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
