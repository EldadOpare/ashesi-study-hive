import { useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { Booking, Room, ScheduleBlock } from "@/lib/types";

const todayStr = () => new Date().toISOString().slice(0, 10);

export function useDashboardData() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(
    supabaseConfigured ? null : "Supabase is not configured (missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)",
  );

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    async function load() {
      const [roomsRes, blocksRes, bookingsRes] = await Promise.all([
        supabase.from("rooms").select("*").order("building").order("name"),
        supabase.from("schedule_blocks").select("*"),
        supabase.from("bookings").select("*").eq("date", todayStr()),
      ]);
      if (cancelled) return;

      const firstError = roomsRes.error || blocksRes.error || bookingsRes.error;
      if (firstError) {
        setError(firstError.message);
      } else {
        setRooms(roomsRes.data as Room[]);
        setBlocks(blocksRes.data as ScheduleBlock[]);
        setBookings(bookingsRes.data as Booking[]);
      }
      setLoading(false);
    }

    load();

    const channel = supabase
      .channel("bookings-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "bookings" }, (payload) => {
        const row = payload.new as Booking;
        if (row.date === todayStr()) setBookings((prev) => [...prev, row]);
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  return { rooms, blocks, bookings, loading, error };
}
