import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRooms } from "@/hooks/use-rooms";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { formatMinutes } from "@/lib/status";
import type { ScheduleBlock } from "@/lib/types";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_START = 7 * 60; // 7:00am
const DAY_END = 21 * 60; // 9:00pm
const HOURS = Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }, (_, i) => DAY_START + i * 60);

const toMins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export default function CalendarPage() {
  const { rooms, loading: roomsLoading } = useRooms();
  const [roomId, setRoomId] = useState<string>("");
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (rooms.length > 0 && !roomId) setRoomId(rooms[0].id);
  }, [rooms, roomId]);

  useEffect(() => {
    if (!roomId || !supabaseConfigured) return;
    let cancelled = false;
    setLoading(true);
    supabase
      .from("schedule_blocks")
      .select("*")
      .eq("room_id", roomId)
      .then(({ data }) => {
        if (!cancelled) {
          setBlocks((data as ScheduleBlock[]) ?? []);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  const byDay = useMemo(() => {
    const grouped: ScheduleBlock[][] = Array.from({ length: 7 }, () => []);
    for (const block of blocks) {
      if (block.day_of_week >= 0 && block.day_of_week < 7) grouped[block.day_of_week].push(block);
    }
    return grouped;
  }, [blocks]);

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const totalMinutes = DAY_END - DAY_START;

  return (
    <div className="container mx-auto px-4 py-10 max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <CalendarDays className="h-7 w-7 text-primary" />
        <div>
          <h1 className="font-display text-3xl text-foreground">Room schedule</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Pick a room to see its week — gaps are free time.</p>
        </div>
      </div>

      <div className="mb-6 max-w-xs">
        <Select value={roomId} onValueChange={setRoomId}>
          <SelectTrigger>
            <SelectValue placeholder={roomsLoading ? "Loading rooms…" : "Select a room"} />
          </SelectTrigger>
          <SelectContent>
            {rooms.map((room) => (
              <SelectItem key={room.id} value={room.id}>
                {room.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedRoom && (
        <p className="mb-4 flex items-center text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 mr-1.5" />
          {selectedRoom.building} · <span className="capitalize ml-1">{selectedRoom.room_type.replace("_", " ")}</span>
        </p>
      )}

      {loading ? (
        <Skeleton className="h-[560px] w-full" />
      ) : (
        <Card className="overflow-hidden">
          {/* Day header row */}
          <div className="grid grid-cols-[3.5rem_1fr] border-b border-border bg-muted/50">
            <div />
            <div className="grid grid-cols-7">
              {DAY_SHORT.map((d) => (
                <div key={d} className="py-1.5 text-center text-xs font-medium text-muted-foreground border-l border-border">
                  {d}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[3.5rem_1fr]">
            {/* Time axis */}
            <div className="relative" style={{ height: `${totalMinutes}px` }}>
              {HOURS.map((h) => (
                <div
                  key={h}
                  className="absolute -translate-y-1/2 right-2 text-[11px] text-muted-foreground"
                  style={{ top: `${h - DAY_START}px` }}
                >
                  {formatMinutes(h).replace(" ", "")}
                </div>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7">
              {DAYS.map((day, i) => (
                <div key={day} className="relative border-l border-border" style={{ height: `${totalMinutes}px` }}>
                  {HOURS.map((h) => (
                    <div key={h} className="absolute inset-x-0 border-t border-border/50" style={{ top: `${h - DAY_START}px` }} />
                  ))}
                  {byDay[i].map((block) => {
                    const start = Math.max(toMins(block.start_time), DAY_START);
                    const end = Math.min(toMins(block.end_time), DAY_END);
                    if (end <= start) return null;
                    return (
                      <div
                        key={block.id}
                        className="absolute inset-x-0.5 rounded-md bg-primary/15 border border-primary/30 px-1.5 py-0.5 overflow-hidden"
                        style={{ top: `${start - DAY_START}px`, height: `${end - start}px` }}
                        title={`${block.course_code ?? ""} ${block.course_name ?? ""}`.trim() || undefined}
                      >
                        <p className="text-[10px] font-medium text-primary leading-tight truncate">
                          {block.course_code ?? "Class"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {!roomsLoading && rooms.length === 0 && (
        <p className="text-center text-muted-foreground py-12">
          No rooms yet — an admin needs to upload the timetable first.
        </p>
      )}
    </div>
  );
}
