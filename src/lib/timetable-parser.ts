import { Workbook } from "exceljs";

const DAY_INDEX: Record<string, number> = {
  monday: 0,
  tuesday: 1,
  wednesday: 2,
  thursday: 3,
  friday: 4,
  saturday: 5,
  sunday: 6,
};

export interface ParsedBlock {
  room: string;
  day: number; // 0 = Monday … 6 = Sunday
  startTime: string;
  endTime: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string;
  courseCode: string | null;
  courseName: string | null;
  enrollment: number | null;
}

export interface ParsedTimetable {
  blocks: ParsedBlock[];
  rooms: string[]; // distinct room names found, sorted
}

function toIsoDate(raw: string): string {
  // Timetable exports dates as "DD-MM-YYYY".
  const [d, m, y] = raw.split("-");
  if (d && m && y) return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  return raw;
}

function cellText(row: import("exceljs").Row, col: number | undefined): string {
  if (!col) return "";
  const value = row.getCell(col).value;
  return value === null || value === undefined ? "" : String(value).trim();
}

export async function parseTimetable(file: File): Promise<ParsedTimetable> {
  const buffer = await file.arrayBuffer();
  const workbook = new Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("The workbook has no sheets.");

  const col: Record<string, number> = {};
  sheet.getRow(1).eachCell((cell, c) => {
    col[String(cell.value ?? "").trim().toLowerCase()] = c;
  });

  const required = ["day", "from time", "to time", "timetable start date", "timetable end date", "location"];
  const missing = required.filter((key) => !col[key]);
  if (missing.length > 0) {
    throw new Error(`Missing expected column(s): ${missing.join(", ")}. Check the file matches the timetable export format.`);
  }

  const blocks: ParsedBlock[] = [];
  const seen = new Set<string>();
  const roomSet = new Set<string>();

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const day = DAY_INDEX[cellText(row, col["day"]).toLowerCase()];
    if (day === undefined) return;

    const startTime = cellText(row, col["from time"]);
    const endTime = cellText(row, col["to time"]);
    const fromDate = toIsoDate(cellText(row, col["timetable start date"]));
    const toDate = toIsoDate(cellText(row, col["timetable end date"]));
    const courseCode = cellText(row, col["course code"]) || null;
    const courseName = cellText(row, col["course name"]) || null;
    const enrollmentRaw = cellText(row, col["number of enrollments"]);
    const enrollment = enrollmentRaw ? Number.parseInt(enrollmentRaw, 10) : null;

    const rooms = [cellText(row, col["location"]), cellText(row, col["additional location"])].filter(
      (r) => r && r !== "-",
    );

    for (const room of rooms) {
      roomSet.add(room);
      const key = [room, day, startTime, endTime, fromDate, toDate].join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      blocks.push({ room, day, startTime, endTime, fromDate, toDate, courseCode, courseName, enrollment: Number.isFinite(enrollment) ? enrollment : null });
    }
  });

  return { blocks, rooms: Array.from(roomSet).sort() };
}
