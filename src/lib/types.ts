export type RoomType = "classroom" | "lab" | "hall" | "study_room" | "other";

export interface Room {
  id: string;
  name: string;
  building: string;
  room_type: RoomType;
}

export interface ScheduleBlock {
  id: string;
  room_id: string;
  day_of_week: number; // 0 = Monday … 6 = Sunday
  start_time: string; // "HH:MM:SS"
  end_time: string;
  from_date: string; // "YYYY-MM-DD"
  to_date: string;
  course_code: string | null;
  course_name: string | null;
  enrollment: number | null;
}

export interface RoomOccupancy {
  room_id: string;
  count: number;
  updated_at: string;
}

export type BookingSource = "exam" | "manual" | "report";

export interface Booking {
  id: string;
  room_id: string;
  date: string; // "YYYY-MM-DD"
  start_time: string;
  end_time: string;
  label: string | null;
  source: BookingSource;
}
