import { useEffect, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, isSameDay, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRooms } from "@/hooks/use-rooms";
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
  return gaps.filter((g) => g.end - g.start >= 30);
}

export default function CalendarPage() {
  const { rooms, loading: roomsLoading } = useRooms();
  const [roomId, setRoomId] = useState("");
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [panelDay, setPanelDay] = useState<Date | null>(null);
  const [scope, setScope] = useState<"classes" | "free">("free");

  useEffect(() => {
    if (rooms.length > 0 && !roomId) setRoomId(rooms[0].id);
  }, [rooms, roomId]);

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

  const today = new Date();
  const railDay = panelDay ?? today;
  const railBlocks = blocksForDay(railDay);
  const railGaps = freeGapsFor(railBlocks);

  const freeCard = (g: { start: number; end: number }, i: number) => (
    <div key={i} className="rounded-lg border border-free/30 bg-free/5 p-2.5 text-sm">
      <p className="font-medium text-free">Free</p>
      <p className="text-muted-foreground text-xs mt-0.5">{formatMinutes(g.start)} – {formatMinutes(g.end)}</p>
    </div>
  );
  const classCard = (b: ScheduleBlock) => (
    <div key={b.id} className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-sm">
      <p className="font-medium text-primary">{b.course_code ?? "Class"}</p>
      <p className="text-muted-foreground text-xs mt-0.5">{formatMinutes(toMins(b.start_time))} – {formatMinutes(toMins(b.end_time))}</p>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-foreground">Calendar</h1>
          <p className="text-muted-foreground text-sm mt-0.5">See when a room is free before you walk over.</p>
        </div>
        <div className="w-56">
          <Select value={roomId} onValueChange={setRoomId}>
            <SelectTrigger>
              <SelectValue placeholder={roomsLoading ? "Loading…" : "Select a room"} />
            </SelectTrigger>
            <SelectContent>
              {rooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>{room.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedRoom && (
        <p className="mb-4 flex items-center text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 mr-1.5" />
          {selectedRoom.building} · <span className="capitalize ml-1">{selectedRoom.room_type.replace("_", " ")}</span>
        </p>
      )}

      {roomsLoading ? (
        <Skeleton className="h-[480px] w-full" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-start">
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
            <CardContent className="p-3 max-h-[calc(100vh-16rem)] overflow-y-auto space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-0.5">
                {panelDay ? format(railDay, "EEE, MMM d") : "Today"}
              </p>
              {scope === "free" ? (
                railGaps.length === 0 ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">No free classrooms today.</div>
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
            <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 py-3">
              <CardTitle className="font-display text-xl">{format(currentDate, "MMMM yyyy")}</CardTitle>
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
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                  <div key={i} className="py-2 text-center text-xs font-medium text-muted-foreground border-r last:border-r-0">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {Array.from({ length: monthStart.getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-24 md:h-28 border-r border-b bg-muted/5 last:border-r-0" />
                ))}
                {days.map((day) => {
                  const dayBlocks = blocksForDay(day);
                  const gaps = freeGapsFor(dayBlocks);
                  const isToday = isSameDay(day, today);
                  const isPanelDay = isSameDay(day, railDay);
                  return (
                    <div
                      key={day.toString()}
                      onClick={() => setPanelDay(day)}
                      className={`h-24 md:h-28 border-r border-b p-1.5 cursor-pointer transition-colors last:border-r-0 hover:bg-primary/5 ${isToday ? "bg-primary/5" : ""} ${isPanelDay ? "ring-2 ring-inset ring-primary/60" : ""}`}
                    >
                      <span className={`inline-flex items-center justify-center w-6 h-6 text-xs rounded-full ${isToday ? "bg-primary text-white" : "text-foreground/70"}`}>
                        {format(day, "d")}
                      </span>
                      <div className="mt-1 space-y-1 overflow-hidden">
                        {dayBlocks.length === 0 ? (
                          <div className="text-[10px] px-1.5 py-0.5 rounded truncate bg-free/10 text-free border border-free/30">Free all day</div>
                        ) : (
                          <>
                            {gaps.slice(0, 1).map((g, i) => (
                              <div key={i} className="text-[10px] px-1.5 py-0.5 rounded truncate bg-free/10 text-free border border-free/30">
                                Free {formatMinutes(g.start)}
                              </div>
                            ))}
                            {dayBlocks.slice(0, 1).map((b) => (
                              <div key={b.id} className="text-[10px] px-1.5 py-0.5 rounded truncate bg-primary/10 text-primary border border-primary/20">
                                {formatMinutes(toMins(b.start_time))} {b.course_code}
                              </div>
                            ))}
                            {dayBlocks.length > 1 && (
                              <p className="text-[10px] text-muted-foreground px-1.5">+{dayBlocks.length - 1} more</p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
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
