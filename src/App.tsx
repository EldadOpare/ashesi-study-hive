import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/Header";
import { AuthProvider } from "@/lib/auth";
import { Dashboard } from "@/pages/Dashboard";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import FAQ from "@/pages/FAQ";
import CalendarPage from "@/pages/Calendar";

// Pulls in exceljs for the schedule upload flow — code-split so it's only
// downloaded by admins, not every visitor checking room availability.
const Admin = lazy(() => import("@/pages/Admin"));

function NotFound() {
  return (
    <div className="container mx-auto px-4 py-24 text-center">
      <h1 className="font-display text-3xl text-foreground mb-2">Page not found</h1>
      <p className="text-muted-foreground">That page doesn't exist.</p>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-background flex flex-col font-sans">
        <Header />
        <main className="flex-1">
          <Switch>
            <Route path="/" component={CalendarPage} />
            <Route path="/spaces" component={Dashboard} />
            <Route path="/calendar" component={CalendarPage} />
            <Route path="/welcome" component={Home} />
            <Route path="/faq" component={FAQ} />
            <Route path="/login" component={Login} />
            <Route path="/admin">
              <Suspense fallback={<div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}>
                <Admin />
              </Suspense>
            </Route>
            <Route component={NotFound} />
          </Switch>
        </main>
        <footer className="border-t py-4 text-center text-xs text-muted-foreground">
          Built by GDG Ashesi · room data from the Fall 2026 timetable
        </footer>
      </div>
    </AuthProvider>
  );
}

export default App;
