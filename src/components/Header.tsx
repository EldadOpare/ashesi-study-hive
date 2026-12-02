import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

const NAV_LINKS = [
  { href: "/", label: "Calendar" },
  { href: "/spaces", label: "Find a Space" },
  { href: "/faq", label: "FAQ" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const { user, isAdmin, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center relative">
        <Link href="/" className="flex items-center shrink-0 transition-opacity hover:opacity-80">
          <img src="/ashesi-logo.png" alt="Ashesi" className="h-8 md:h-12 w-auto" />
        </Link>

        <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center">
          <span className="font-display text-lg leading-none tracking-tight text-primary">ASHESI</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Study Hive</span>
        </div>

        <div className="ml-auto flex items-center gap-4">
          <nav className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm transition-colors hover:text-primary ${location === link.href ? "text-primary" : "text-muted-foreground"}`}
              >
                {link.label}
              </Link>
            ))}
            {isAdmin && (
              <Link href="/admin" className={`text-sm transition-colors hover:text-primary ${location === "/admin" ? "text-primary" : "text-muted-foreground"}`}>
                Admin
              </Link>
            )}
          </nav>

          <div className="hidden md:block">
            {user ? (
              <Button variant="outline" size="sm" onClick={() => signOut()}>Sign out</Button>
            ) : (
              <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
            )}
          </div>

          <button type="button" onClick={() => setOpen((v) => !v)} className="md:hidden p-2 text-foreground" aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t border-border/40 px-4 py-3 flex flex-col gap-1">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-primary hover:bg-accent">
              {link.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-primary hover:bg-accent">
              Admin
            </Link>
          )}
          {user ? (
            <button onClick={() => { signOut(); setOpen(false); }} className="px-3 py-2 text-left rounded-md text-sm text-muted-foreground hover:text-primary hover:bg-accent">
              Sign out
            </button>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-primary hover:bg-accent">
              Sign in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
