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

  const freeCount = withStatus.filter((r) => r.status.kind !== "busy").length;

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="hero-gradient rounded-2xl border p-6 mb-6">
        <h1 className="font-display text-2xl md:text-3xl font-medium">What's free right now</h1>
        <p className="text-muted-foreground mt-1">
          {loading
            ? "Loading live room status…"
            : `${freeCount} of ${rooms.length} rooms are free or freeing up soon, as of ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`}
        </p>
      </div>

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">No rooms match.</p>
      ) : (
        <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3")}>
          {filtered.map(({ room, status }) => (
            <RoomCard key={room.id} room={room} status={status} />
          ))}
        </div>
      )}
    </div>
  );
}
