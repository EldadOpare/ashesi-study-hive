import { useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";

const checkedInKey = (roomId: string) => `study-hive:checked-in:${roomId}`;

export function useOccupancy(roomId: string) {
  const [count, setCount] = useState<number | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);

  useEffect(() => {
    if (!roomId) return;
    setCheckedIn(localStorage.getItem(checkedInKey(roomId)) === "1");
  }, [roomId]);

  useEffect(() => {
    if (!roomId || !supabaseConfigured) return;
    let cancelled = false;

    supabase
      .from("room_occupancy")
      .select("count")
      .eq("room_id", roomId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setCount(data?.count ?? 0);
      });

    const channel = supabase
      .channel(`occupancy-${roomId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_occupancy", filter: `room_id=eq.${roomId}` },
        (payload) => {
          const row = payload.new as { count?: number } | undefined;
          if (row?.count !== undefined) setCount(row.count);
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  async function adjust(delta: number, nextCheckedIn: boolean) {
    const { data, error } = await supabase.rpc("adjust_occupancy", { p_room_id: roomId, p_delta: delta });
    if (!error && typeof data === "number") {
      setCount(data);
      setCheckedIn(nextCheckedIn);
      localStorage.setItem(checkedInKey(roomId), nextCheckedIn ? "1" : "0");
    }
  }

  return {
    count,
    checkedIn,
    checkIn: () => adjust(1, true),
    checkOut: () => adjust(-1, false),
  };
}
