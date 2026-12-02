import type { Booking, ScheduleBlock } from "@/lib/types";

export type RoomStatusKind = "free" | "soon" | "busy";

export interface RoomStatus {
  kind: RoomStatusKind;
  label: string;
  occupant?: string;
}

interface Interval {
  start: number; // minutes since midnight
  end: number;
  label?: string;
}

const SOON_THRESHOLD_MINUTES = 15;

const toMins = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export const formatMinutes = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return min === 0 ? `${hour12} ${period}` : `${hour12}:${String(min).padStart(2, "0")} ${period}`;
};

// Monday = 0 … Sunday = 6, matching the timetable's own convention.
export const isoDayOfWeek = (date: Date) => (date.getDay() + 6) % 7;

export function intervalsForRoomToday(
  roomId: string,
  blocks: ScheduleBlock[],
  bookings: Booking[],
  today: Date,
): Interval[] {
  const todayStr = today.toISOString().slice(0, 10);
  const dow = isoDayOfWeek(today);

  const fromBlocks = blocks
    .filter((b) => b.room_id === roomId && b.day_of_week === dow && b.from_date <= todayStr && todayStr <= b.to_date)
    .map((b) => ({ start: toMins(b.start_time), end: toMins(b.end_time), label: b.course_code ?? undefined }));

  const fromBookings = bookings
    .filter((b) => b.room_id === roomId && b.date === todayStr)
    .map((b) => ({ start: toMins(b.start_time), end: toMins(b.end_time), label: b.label ?? undefined }));

  return [...fromBlocks, ...fromBookings].sort((a, b) => a.start - b.start);
}

export function statusFromIntervals(intervals: Interval[], now: Date): RoomStatus {
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const current = intervals.find((iv) => iv.start <= nowMins && nowMins < iv.end);
  if (current) {
    return { kind: "busy", label: `Busy until ${formatMinutes(current.end)}`, occupant: current.label };
  }

  const next = intervals.find((iv) => iv.start > nowMins);
  if (next && next.start - nowMins <= SOON_THRESHOLD_MINUTES) {
    const mins = next.start - nowMins;
    return { kind: "soon", label: `Free for ${mins} more min` };
  }
  if (next) {
    return { kind: "free", label: `Free until ${formatMinutes(next.start)}` };
  }
  return { kind: "free", label: "Free rest of the day" };
}

export function roomStatus(
  roomId: string,
  blocks: ScheduleBlock[],
  bookings: Booking[],
  now: Date = new Date(),
): RoomStatus {
  return statusFromIntervals(intervalsForRoomToday(roomId, blocks, bookings, now), now);
}
