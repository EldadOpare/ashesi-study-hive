export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center gap-3">
        <img src="/ashesi-logo.png" alt="Ashesi" className="h-9 w-auto" />
        <div className="flex flex-col leading-none">
          <span className="font-display font-medium text-base">Ashesi Study Hive</span>
          <span className="text-xs text-muted-foreground">GDG Ashesi</span>
        </div>
      </div>
    </header>
  );
}
