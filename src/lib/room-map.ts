import type { RoomType } from "@/lib/types";

// Known mappings from the raw "Location" strings in the Ashesi timetable
// export to a building + room type. Seeds suggestions in the Admin upload
// flow for rooms that aren't in the database yet — hand-curated once,
// cheaper and more reliable than guessing with regex.
export const ROOM_MAP: Record<string, { building: string; type: RoomType }> = {
  "Apt Hall 216": { building: "Apt Hall", type: "classroom" },
  "Apt Hall 217": { building: "Apt Hall", type: "classroom" },
  "Bio Lab": { building: "Science Labs", type: "lab" },
  "Databank Foundation Hall 218": { building: "Databank Foundation Hall", type: "classroom" },
  "EE lab": { building: "Science Labs", type: "lab" },
  "Fab Lab 203": { building: "Fab Lab", type: "lab" },
  "Fab Lab 303": { building: "Fab Lab", type: "lab" },
  "Greene Lounge": { building: "Greene", type: "study_room" },
  "Jackson Hall 115": { building: "Jackson", type: "classroom" },
  "Jackson Hall 116": { building: "Jackson", type: "classroom" },
  "Jackson Lab 221": { building: "Jackson", type: "lab" },
  "Jackson Lab 222": { building: "Jackson", type: "lab" },
  "King Eng. Lab 102": { building: "King Engineering", type: "lab" },
  "ME Lab": { building: "Science Labs", type: "lab" },
  "Norton-Motulsky 207A": { building: "Norton-Motulsky", type: "classroom" },
  "Norton-Motulsky 207B": { building: "Norton-Motulsky", type: "classroom" },
  "Nutor Hall 100": { building: "Nutor", type: "classroom" },
  "Nutor Hall 115": { building: "Nutor", type: "classroom" },
  "Nutor Hall 216": { building: "Nutor", type: "classroom" },
  "Science Lab": { building: "Science Labs", type: "lab" },
  "STEM - First Floor: Classroom 5": { building: "STEM", type: "classroom" },
  "STEM - First Floor: Classroom 6": { building: "STEM", type: "classroom" },
  "STEM - Ground Floor: Classroom 3": { building: "STEM", type: "classroom" },
  "STEM - Ground Floor: Classroom 4": { building: "STEM", type: "classroom" },
  "STEM - Ground Floor: CSIS Computing Lab": { building: "STEM", type: "lab" },
  "STEM - Ground Floor: E-Classroom": { building: "STEM", type: "classroom" },
  "STEM - Ground Floor: Engineering Lab A": { building: "STEM", type: "lab" },
  "STEM - Lower Ground Floor: Classroom 1": { building: "STEM", type: "classroom" },
  "STEM - Lower Ground Floor: Classroom 2": { building: "STEM", type: "classroom" },
};
