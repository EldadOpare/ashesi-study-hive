import { Header } from "@/components/Header";
import { Dashboard } from "@/pages/Dashboard";

function App() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <Header />
      <main className="flex-1">
        <Dashboard />
      </main>
      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        Built by GDG Ashesi · room data from the Fall 2026 timetable
      </footer>
    </div>
  );
}

export default App;
