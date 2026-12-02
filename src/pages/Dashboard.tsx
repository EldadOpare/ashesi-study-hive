import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoomCard } from "@/components/RoomCard";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { useNow } from "@/hooks/use-now";
import { roomStatus } from "@/lib/status";
import { cn } from "@/lib/utils";

export function Dashboard() {
  const { rooms, blocks, bookings, loading, error } = useDashboardData();
  const now = useNow();
  const [search, setSearch] = useState("");
  const [building, setBuilding] = useState("all");

  const buildings = useMemo(() => ["all", ...Array.from(new Set(rooms.map((r) => r.building))).sort()], [rooms]);

  const withStatus = useMemo(
    () => rooms.map((room) => ({ room, status: roomStatus(room.id, blocks, bookings, now) })),
    [rooms, blocks, bookings, now],
  );

  const filtered = withStatus.filter(({ room }) => {
    if (building !== "all" && room.building !== building) return false;
    if (search && !room.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const freeCount = withStatus.filter((r) => r.status.kind === "free").length;
  const soonCount = withStatus.filter((r) => r.status.kind === "soon").length;
  const busyCount = withStatus.filter((r) => r.status.kind === "busy").length;

  return (
    <div>
      <div className="relative h-56 md:h-72 overflow-hidden">
        <img src="/campus.webp" alt="Ashesi University campus" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" />
        <div className="relative container mx-auto px-4 h-full flex flex-col justify-end pb-6">
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-white leading-[1.1] animate-in fade-in slide-in-from-bottom-2 duration-700">
            What's free,<br />
            <span className="text-white/90">right now.</span>
          </h1>
          <p className="mt-3 text-white/80 max-w-md">
            {loading
              ? "Loading live room status…"
              : `As of ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · ${rooms.length} spaces tracked`}
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4">
        {!loading && (
          <div className="flex flex-wrap gap-3 -mt-5 relative mb-6">
            <StatChip count={freeCount} label="Free" className="bg-emerald-50 text-emerald-700 border-emerald-200" />
            <StatChip count={soonCount} label="Ending soon" className="bg-orange-50 text-orange-600 border-orange-200" />
            <StatChip count={busyCount} label="Busy" className="bg-red-50 text-red-600 border-red-200" />
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            Couldn't load live data: {error}. Check that Supabase env vars are set and the schema is seeded.
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search rooms…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <Tabs value={building} onValueChange={setBuilding} className="mb-6">
          <TabsList className="flex-wrap h-auto">
            {buildings.map((b) => (
              <TabsTrigger key={b} value={b} className="capitalize">
                {b === "all" ? "All buildings" : b}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pb-10">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground text-center py-12">No rooms match.</p>
        ) : (
          <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10")}>
            {filtered.map(({ room, status }) => (
              <RoomCard key={room.id} room={room} status={status} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatChip({ count, label, className }: { count: number; label: string; className: string }) {
  return (
    <div className={cn("rounded-xl border px-4 py-2 shadow-sm flex items-center gap-2", className)}>
      <span className="font-display text-xl font-bold">{count}</span>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
