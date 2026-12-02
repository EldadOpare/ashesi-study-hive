import { useState } from "react";
import { Link, Redirect } from "wouter";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase";

export default function Login() {
  const { user, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (user) return <Redirect to="/calendar" />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setPending(true);
    setError(null);
    setNotice(null);
    const fn = mode === "signin" ? signIn : signUp;
    const message = await fn(email, password);
    setPending(false);
    if (message) {
      setError(message);
    } else if (mode === "signup") {
      setNotice("Account created. Check your inbox to confirm your email, then sign in.");
    }
  };

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] grid lg:grid-cols-[1.2fr_1fr] bg-background">
      <div className="relative hidden lg:block overflow-hidden">
        <img src="/campus.webp" alt="Ashesi University campus" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div
          className="absolute -bottom-px -left-px w-40 h-40 bg-primary"
          style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
          aria-hidden="true"
        />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="font-display text-3xl leading-tight">
            Keep the schedule
            <br />
            up to date.
          </p>
          <p className="text-sm text-white/80 mt-2">Ashesi Study Hive · Admin</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-16 lg:py-8">
        <div className="w-full max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="mb-8">
            <p className="font-display text-2xl text-foreground">{mode === "signin" ? "Welcome back" : "Create an account"}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "signin"
                ? "Sign in to manage the schedule and spaces."
                : "Use your Ashesi email to request access."}
            </p>
          </div>

          {!supabaseConfigured && (
            <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              Supabase isn't configured yet — copy .env.example to .env.local and fill in your project's URL and anon key.
            </p>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@ashesi.edu.gh"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {notice && <p className="text-sm text-primary">{notice}</p>}

            <Button type="submit" className="w-full" disabled={pending || !supabaseConfigured}>
              {pending ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "Need an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
                setNotice(null);
              }}
              className="text-primary font-medium hover:underline"
            >
              {mode === "signin" ? "Sign up" : "Sign in"}
            </button>
          </p>

          <p className="mt-8 text-center">
            <Link href="/calendar" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Continue without signing in →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
