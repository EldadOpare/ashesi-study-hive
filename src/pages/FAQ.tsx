import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";

const FAQS = [
  { q: "How does Study Hive know if a room is free?", a: "It cross-references the official Ashesi timetable (classes and exams) with the current time. If no class is scheduled in a room right now, it shows as Free. Lounges and other informal study spaces default to Free unless someone reports them busy." },
  { q: "A room says 'Free' but it's actually full — what do I do?", a: "Open the room's card on the Find a Space page and report its status. That update shows up for everyone else in real time, for the rest of the day." },
  { q: "Can I reserve a room ahead of time?", a: "Not yet — Study Hive shows live and scheduled availability rather than taking reservations. Think of it as a live map of what's open, not a booking system." },
  { q: "What does 'Ending soon' mean?", a: "The room is free right now, but a class starts there within the next 15 minutes." },
  { q: "How often is the timetable updated?", a: "Whenever an admin uploads a new schedule export through the Admin panel — typically once at the start of each term." },
  { q: "Who built this?", a: "Ashesi Study Hive is a student project by GDG Ashesi, built on the real Fall 2026 timetable." },
];

export default function FAQ() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl md:text-4xl text-foreground mb-3">Help Center</h1>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          Answers to common questions about finding a free space on campus.
        </p>
      </div>

      {FAQS.length > 0 ? (
        <Accordion type="single" collapsible className="w-full">
          {FAQS.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border-border">
              <AccordionTrigger className="text-left hover:no-underline hover:text-primary px-4">
                <span className="font-medium text-foreground">{faq.q}</span>
              </AccordionTrigger>
              <AccordionContent className="px-4">
                <div className="text-muted-foreground leading-relaxed">{faq.a}</div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground text-center">No FAQs found.</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-12 p-6 bg-muted/30 rounded-lg text-center">
        <h3 className="font-semibold text-lg mb-2">Still have a question?</h3>
        <p className="text-muted-foreground mb-4">Can't find the answer you're looking for? Reach out directly.</p>
        <a href="mailto:hello@gdgashesi.com" className="inline-flex items-center gap-2 text-primary hover:underline font-medium">
          Contact us
        </a>
      </div>
    </div>
  );
}
