import { useEffect, useMemo, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, isSameDay, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, MapPin, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRooms } from "@/hooks/use-rooms";
import { useNow } from "@/hooks/use-now";
import { useOccupancy } from "@/hooks/use-occupancy";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { formatMinutes, isoDayOfWeek } from "@/lib/status";
import type { ScheduleBlock } from "@/lib/types";

const toMins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const DAY_START = 7 * 60;
const DAY_END = 21 * 60;

function freeGapsFor(blocks: ScheduleBlock[]) {
  const busy = blocks
    .map((b) => ({ start: Math.max(toMins(b.start_time), DAY_START), end: Math.min(toMins(b.end_time), DAY_END) }))
    .sort((a, b) => a.start - b.start);
  const gaps: { start: number; end: number }[] = [];
  let cursor = DAY_START;
  for (const b of busy) {
    if (b.start > cursor) gaps.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < DAY_END) gaps.push({ start: cursor, end: DAY_END });
  return gaps.filter((g) => g.end - g.start >= 15);
}

export default function CalendarPage() {
  const { rooms, loading: roomsLoading } = useRooms();
  const now = useNow();
  const [building, setBuilding] = useState("all");
  const [roomId, setRoomId] = useState("");
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [panelDay, setPanelDay] = useState<Date | null>(null);
  const [scope, setScope] = useState<"classes" | "free">("free");

  const buildings = useMemo(() => ["all", ...Array.from(new Set(rooms.map((r) => r.building))).sort()], [rooms]);
  const roomsInBuilding = building === "all" ? rooms : rooms.filter((r) => r.building === building);

  useEffect(() => {
    if (roomsInBuilding.length > 0 && !roomsInBuilding.some((r) => r.id === roomId)) {
      setRoomId(roomsInBuilding[0].id);
    }
  }, [roomsInBuilding, roomId]);

  useEffect(() => {
    if (!roomId || !supabaseConfigured) return;
    let cancelled = false;
    supabase
      .from("schedule_blocks")
      .select("*")
      .eq("room_id", roomId)
      .then(({ data }) => {
        if (!cancelled) setBlocks((data as ScheduleBlock[]) ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const selectedRoom = rooms.find((r) => r.id === roomId);

  const blocksForDay = (day: Date) => {
    const dow = isoDayOfWeek(day);
    const iso = format(day, "yyyy-MM-dd");
    return blocks
      .filter((b) => b.day_of_week === dow && b.from_date <= iso && iso <= b.to_date)
      .sort((a, b) => toMins(a.start_time) - toMins(b.start_time));
  };

  const railDay = panelDay ?? now;
  const isRailToday = isSameDay(railDay, now);
  const railBlocks = blocksForDay(railDay);
  const railGaps = freeGapsFor(railBlocks);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  // For "today", split into what's free right now vs. later — cleaner and more
  // useful than a flat list of every gap in the day.
  const freeNowGap = isRailToday ? railGaps.find((g) => g.start <= nowMins && nowMins < g.end) : undefined;
  const laterGaps = isRailToday
    ? railGaps.filter((g) => g.start > nowMins)
    : railGaps;
  const isBusyRightNow = isRailToday && !freeNowGap && railBlocks.some((b) => toMins(b.start_time) <= nowMins && nowMins < toMins(b.end_time));

  const freeCard = (g: { start: number; end: number }, i: number) => (
    <div key={i} className="rounded-lg border border-free/30 bg-free/5 p-2.5 text-sm">
      <p className="font-medium text-free">Free</p>
      <p className="text-muted-foreground text-xs mt-0.5">{formatMinutes(g.start)} – {formatMinutes(g.end)}</p>
    </div>
  );
  const classCard = (b: ScheduleBlock) => (
    <div key={b.id} className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium text-primary">{b.course_code ?? "Class"}</p>
        {b.enrollment != null && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground shrink-0">
            <Users className="h-3 w-3" /> {b.enrollment}
          </span>
        )}
      </div>
      <p className="text-muted-foreground text-xs mt-0.5">{formatMinutes(toMins(b.start_time))} – {formatMinutes(toMins(b.end_time))}</p>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl text-foreground">Calendar</h1>
          <p className="text-muted-foreground mt-1">See when a room is free before you walk over.</p>
        </div>
        <div className="flex gap-2">
          <Select value={building} onValueChange={setBuilding}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {buildings.map((b) => (
                <SelectItem key={b} value={b}>{b === "all" ? "All buildings" : b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={roomId} onValueChange={setRoomId}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder={roomsLoading ? "Loading…" : "Select a room"} />
            </SelectTrigger>
            <SelectContent>
              {roomsInBuilding.map((room) => (
                <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedRoom && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 mr-1.5" />
            {selectedRoom.building} · <span className="capitalize ml-1">{selectedRoom.room_type.replace("_", " ")}</span>
          </p>
          <OccupancyWidget roomId={selectedRoom.id} />
        </div>
      )}

      {roomsLoading ? (
        <Skeleton className="h-[480px] w-full" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Left rail */}
          <Card className="overflow-hidden lg:sticky lg:top-24 border border-border">
            <CardHeader className="border-b bg-muted/30 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-display text-base">{scope === "free" ? "Free classes" : "Classes"}</CardTitle>
                {panelDay && (
                  <button type="button" onClick={() => setPanelDay(null)} className="text-xs text-muted-foreground hover:text-foreground">
                    Clear
                  </button>
                )}
              </div>
              <div className="inline-flex w-fit self-start rounded-md border border-border p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setScope("classes")}
                  className={`px-2.5 py-1 rounded ${scope === "classes" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Classes
                </button>
                <button
                  type="button"
                  onClick={() => setScope("free")}
                  className={`px-2.5 py-1 rounded ${scope === "free" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Free classes
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-3 max-h-[calc(100vh-16rem)] overflow-y-auto space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-0.5">
                {isRailToday ? `Today · ${format(now, "h:mm a")}` : format(railDay, "EEE, MMM d")}
              </p>

              {scope === "free" ? (
                isRailToday ? (
                  <>
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-0.5">Free now</p>
                      {freeNowGap ? (
                        <div className="rounded-lg border border-free/30 bg-free/10 p-2.5 text-sm">
                          <p className="font-medium text-free">Free right now</p>
                          <p className="text-muted-foreground text-xs mt-0.5">until {formatMinutes(freeNowGap.end)}</p>
                        </div>
                      ) : (
                        <div className="py-4 text-center text-sm text-muted-foreground">
                          {isBusyRightNow ? "Busy right now." : "No data for right now."}
                        </div>
                      )}
                    </div>
                    {laterGaps.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-0.5">Later today</p>
                        {laterGaps.map(freeCard)}
                      </div>
                    )}
                  </>
                ) : railGaps.length === 0 ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">No free classrooms that day.</div>
                ) : (
                  railGaps.map(freeCard)
                )
              ) : railBlocks.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">No classes this day.</div>
              ) : (
                railBlocks.map(classCard)
              )}
            </CardContent>
          </Card>

          {/* Month grid */}
          <Card className="overflow-hidden border border-border">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 py-4">
              <CardTitle className="font-display text-2xl">{format(currentDate, "MMMM yyyy")}</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" onClick={() => setCurrentDate((d) => addMonths(d, -1))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" onClick={() => setCurrentDate((d) => addMonths(d, 1))}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="grid grid-cols-7 border-b bg-muted/10">
                {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
                  <div key={d} className="py-3 text-center text-xs font-semibold tracking-wider text-muted-foreground border-r last:border-r-0">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {Array.from({ length: monthStart.getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-24 sm:h-28 border-r border-b bg-muted/5 last:border-r-0" />
                ))}
                {days.map((day) => {
                  const dayBlocks = blocksForDay(day);
                  const gaps = freeGapsFor(dayBlocks);
                  const isToday = isSameDay(day, now);
                  const isPanelDay = isSameDay(day, railDay);
                  const hasFree = gaps.length > 0;
                  return (
                    <button
                      type="button"
                      key={day.toString()}
                      onClick={() => setPanelDay(day)}
                      className={`h-24 sm:h-28 border-r border-b flex flex-col items-center justify-center gap-2 transition-colors last:border-r-0 hover:bg-primary/5 ${isToday ? "bg-primary/5" : ""} ${isPanelDay ? "ring-2 ring-inset ring-primary/60" : ""}`}
                    >
                      <span className={`inline-flex items-center justify-center w-9 h-9 text-base rounded-full ${isToday ? "bg-primary text-white" : "text-foreground/80"}`}>
                        {format(day, "d")}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${hasFree ? "bg-free" : dayBlocks.length > 0 ? "bg-busy" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {!roomsLoading && rooms.length === 0 && (
        <p className="text-center text-muted-foreground py-12">No rooms yet — an admin needs to upload the timetable first.</p>
      )}
    </div>
  );
}

function OccupancyWidget({ roomId }: { roomId: string }) {
  const { count, checkedIn, checkIn, checkOut } = useOccupancy(roomId);

  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-muted/30 pl-3 pr-1 py-1 text-sm">
      <Users className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="font-medium text-foreground">{count ?? "–"}</span>
      <span className="text-xs text-muted-foreground">here now</span>
      <Button
        size="sm"
        variant={checkedIn ? "outline" : "default"}
        className="h-7 rounded-full px-3 text-xs"
        onClick={checkedIn ? checkOut : checkIn}
      >
        {checkedIn ? "I left" : "I'm here"}
      </Button>
    </div>
  );
}
