import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoomCard } from "@/components/RoomCard";
import { useRooms } from "@/hooks/use-rooms";

export function Dashboard() {
  const { rooms, loading, error } = useRooms();
  const [search, setSearch] = useState("");
  const [building, setBuilding] = useState("all");

  const buildings = useMemo(() => ["all", ...Array.from(new Set(rooms.map((r) => r.building))).sort()], [rooms]);

  const filtered = rooms.filter((room) => {
    if (building !== "all" && room.building !== building) return false;
    if (search && !room.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl text-foreground mb-2">Find a Space</h1>
        <p className="text-muted-foreground">
          Every classroom, lab, and lounge Study Hive tracks. Open the Calendar to see when one is free.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Couldn't load rooms: {error}. Check that Supabase env vars are set and the schema is seeded.
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or building…"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">No rooms match.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
          {filtered.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}
