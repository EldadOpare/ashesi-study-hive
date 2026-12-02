export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center relative">
        <img src="/ashesi-logo.png" alt="Ashesi" className="h-8 md:h-12 w-auto shrink-0" />

        <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
          <span className="font-display font-bold text-lg leading-none tracking-tight text-primary">ASHESI</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Study Hive</span>
        </div>

        <span className="ml-auto text-xs text-muted-foreground hidden sm:inline">GDG Ashesi</span>
      </div>
    </header>
  );
}
