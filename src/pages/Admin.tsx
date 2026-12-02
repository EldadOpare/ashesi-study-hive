import { useMemo, useRef, useState } from "react";
import { Redirect } from "wouter";
import { AlertCircle, CheckCircle2, Loader2, Pencil, ShieldAlert, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { useRooms } from "@/hooks/use-rooms";
import { supabase } from "@/lib/supabase";
import { ROOM_MAP } from "@/lib/room-map";
import { parseTimetable, type ParsedTimetable } from "@/lib/timetable-parser";
import type { RoomType } from "@/lib/types";
import { cn } from "@/lib/utils";

const ROOM_TYPES: RoomType[] = ["classroom", "lab", "hall", "study_room", "other"];

interface RoomAssignment {
  building: string;
  type: RoomType;
  skip: boolean;
  matched: boolean; // already exists in the rooms table
}

export default function Admin() {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  if (!user) return <Redirect to="/login" />;
  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-lg text-center">
        <ShieldAlert className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
        <h1 className="font-display text-2xl text-foreground mb-2">Not authorized</h1>
        <p className="text-muted-foreground">
          Your account doesn't have admin access yet. Ask an existing admin to flip{" "}
          <code className="text-xs bg-muted px-1.5 py-0.5 rounded">is_admin</code> on your profile row in Supabase.
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl">
      <h1 className="font-display text-3xl text-foreground mb-1">Admin</h1>
      <p className="text-muted-foreground text-sm mb-8">Upload the term timetable and manage tracked spaces.</p>

      <Tabs defaultValue="upload">
        <TabsList>
          <TabsTrigger value="upload">Upload Schedule</TabsTrigger>
          <TabsTrigger value="spaces">Manage Spaces</TabsTrigger>
        </TabsList>
        <TabsContent value="upload">
          <UploadSchedule />
        </TabsContent>
        <TabsContent value="spaces">
          <ManageSpaces />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UploadSchedule() {
  const { rooms, refetch } = useRooms();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedTimetable | null>(null);
  const [assignments, setAssignments] = useState<Record<string, RoomAssignment>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const existingByName = useMemo(() => new Map(rooms.map((r) => [r.name, r])), [rooms]);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParsing(true);
    setParseError(null);
    setParsed(null);
    setResult(null);
    setImportError(null);
    try {
      const timetable = await parseTimetable(file);
      const nextAssignments: Record<string, RoomAssignment> = {};
      for (const room of timetable.rooms) {
        const existing = existingByName.get(room);
        const suggestion = ROOM_MAP[room];
        nextAssignments[room] = existing
          ? { building: existing.building, type: existing.room_type, skip: false, matched: true }
          : { building: suggestion?.building ?? "", type: suggestion?.type ?? "classroom", skip: false, matched: false };
      }
      setAssignments(nextAssignments);
      setParsed(timetable);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Couldn't parse that file.");
    } finally {
      setParsing(false);
    }
  }

  function updateAssignment(room: string, patch: Partial<RoomAssignment>) {
    setAssignments((prev) => ({ ...prev, [room]: { ...prev[room], ...patch } }));
  }

  const readyToImport =
    parsed !== null &&
    parsed.rooms.every((room) => assignments[room]?.skip || assignments[room]?.building.trim().length > 0);

  async function onImport() {
    if (!parsed) return;
    setImporting(true);
    setImportError(null);
    setResult(null);

    try {
      const roomsToWrite = parsed.rooms
        .filter((room) => !assignments[room]?.skip)
        .map((room) => ({ name: room, building: assignments[room].building.trim(), room_type: assignments[room].type }));

      if (roomsToWrite.length === 0) throw new Error("Every room was skipped — nothing to import.");

      const { data: upserted, error: upsertError } = await supabase
        .from("rooms")
        .upsert(roomsToWrite, { onConflict: "name" })
        .select("id, name");
      if (upsertError) throw upsertError;

      const idByName = new Map((upserted ?? []).map((r) => [r.name as string, r.id as string]));
      const roomIds = Array.from(idByName.values());

      const { error: deleteError } = await supabase.from("schedule_blocks").delete().in("room_id", roomIds);
      if (deleteError) throw deleteError;

      const rows = parsed.blocks
        .filter((b) => idByName.has(b.room))
        .map((b) => ({
          room_id: idByName.get(b.room),
          day_of_week: b.day,
          start_time: b.startTime,
          end_time: b.endTime,
          from_date: b.fromDate,
          to_date: b.toDate,
          course_code: b.courseCode,
          course_name: b.courseName,
          enrollment: b.enrollment,
        }));

      for (let i = 0; i < rows.length; i += 500) {
        const { error: insertError } = await supabase.from("schedule_blocks").insert(rows.slice(i, i + 500));
        if (insertError) throw insertError;
      }

      setResult(`Imported ${roomsToWrite.length} room${roomsToWrite.length === 1 ? "" : "s"} and ${rows.length} class block${rows.length === 1 ? "" : "s"}.`);
      setParsed(null);
      setFileName("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      refetch();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Upload the term timetable</CardTitle>
        <p className="text-sm text-muted-foreground">
          An .xlsx export with Day, From Time, To Time, Timetable Start/End Date, Location, Course Code and Course Name
          columns. Importing replaces the weekly schedule for every room in the file.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <input ref={fileInputRef} type="file" accept=".xlsx" onChange={onFileChange} className="hidden" id="timetable-file" />
          <Label
            htmlFor="timetable-file"
            className="inline-flex items-center gap-2 cursor-pointer rounded-md border border-dashed border-input px-4 py-3 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <Upload className="h-4 w-4" />
            {fileName || "Choose a .xlsx file…"}
          </Label>
          {parsing && <p className="mt-2 text-sm text-muted-foreground flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Parsing…</p>}
          {parseError && <p className="mt-2 text-sm text-destructive flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5" /> {parseError}</p>}
        </div>

        {parsed && (
          <>
            <p className="text-sm text-muted-foreground">
              Found {parsed.rooms.length} room{parsed.rooms.length === 1 ? "" : "s"} and {parsed.blocks.length} class
              block{parsed.blocks.length === 1 ? "" : "s"}. Fill in building/type for new rooms, or skip ones you don't track.
            </p>
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-xs">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Room</th>
                    <th className="text-left px-3 py-2 font-medium">Building</th>
                    <th className="text-left px-3 py-2 font-medium">Type</th>
                    <th className="text-left px-3 py-2 font-medium">Skip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {parsed.rooms.map((room) => {
                    const a = assignments[room];
                    if (!a) return null;
                    return (
                      <tr key={room} className={cn(a.skip && "opacity-50")}>
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{room}</p>
                          <p className="text-xs text-muted-foreground">{a.matched ? "Already tracked" : "New room"}</p>
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            value={a.building}
                            disabled={a.skip}
                            onChange={(e) => updateAssignment(room, { building: e.target.value })}
                            placeholder="Building"
                            className="h-8 w-36"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Select value={a.type} onValueChange={(v) => updateAssignment(room, { type: v as RoomType })} disabled={a.skip}>
                            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {ROOM_TYPES.map((t) => (
                                <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-3 py-2">
                          <input type="checkbox" checked={a.skip} onChange={(e) => updateAssignment(room, { skip: e.target.checked })} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {importError && <p className="text-sm text-destructive flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5" /> {importError}</p>}

            <Button onClick={onImport} disabled={!readyToImport || importing}>
              {importing ? "Importing…" : "Import schedule"}
            </Button>
          </>
        )}

        {result && <p className="text-sm text-primary flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> {result}</p>}
      </CardContent>
    </Card>
  );
}

function ManageSpaces() {
  const { rooms, loading, refetch } = useRooms();
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ name: string; building: string; type: RoomType }>({ name: "", building: "", type: "classroom" });
  const [adding, setAdding] = useState(false);
  const [newRoom, setNewRoom] = useState<{ name: string; building: string; type: RoomType }>({ name: "", building: "", type: "classroom" });
  const [error, setError] = useState<string | null>(null);

  function startEdit(room: (typeof rooms)[number]) {
    setEditing(room.id);
    setDraft({ name: room.name, building: room.building, type: room.room_type });
  }

  async function saveEdit(id: string) {
    setError(null);
    const { error: err } = await supabase
      .from("rooms")
      .update({ name: draft.name.trim(), building: draft.building.trim(), room_type: draft.type })
      .eq("id", id);
    if (err) setError(err.message);
    else {
      setEditing(null);
      refetch();
    }
  }

  async function deleteRoom(id: string) {
    setError(null);
    const { error: err } = await supabase.from("rooms").delete().eq("id", id);
    if (err) setError(err.message);
    else {
      setConfirmDelete(null);
      refetch();
    }
  }

  async function addRoom() {
    if (!newRoom.name.trim() || !newRoom.building.trim()) return;
    setError(null);
    const { error: err } = await supabase.from("rooms").insert({
      name: newRoom.name.trim(),
      building: newRoom.building.trim(),
      room_type: newRoom.type,
    });
    if (err) setError(err.message);
    else {
      setNewRoom({ name: "", building: "", type: "classroom" });
      setAdding(false);
      refetch();
    }
  }

  return (
    <Card className="mt-4">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Spaces</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setAdding((v) => !v)}>
          {adding ? "Cancel" : "Add room"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-sm text-destructive flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5" /> {error}</p>}

        {adding && (
          <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-3">
            <div className="space-y-1">
              <Label className="text-xs">Name</Label>
              <Input className="h-8 w-44" value={newRoom.name} onChange={(e) => setNewRoom((r) => ({ ...r, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Building</Label>
              <Input className="h-8 w-36" value={newRoom.building} onChange={(e) => setNewRoom((r) => ({ ...r, building: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select value={newRoom.type} onValueChange={(v) => setNewRoom((r) => ({ ...r, type: v as RoomType }))}>
                <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROOM_TYPES.map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={addRoom}>Save</Button>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="rounded-lg border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground text-xs">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Name</th>
                  <th className="text-left px-3 py-2 font-medium">Building</th>
                  <th className="text-left px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rooms.map((room) => (
                  <tr key={room.id}>
                    {editing === room.id ? (
                      <>
                        <td className="px-3 py-2">
                          <Input className="h-8" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
                        </td>
                        <td className="px-3 py-2">
                          <Input className="h-8 w-32" value={draft.building} onChange={(e) => setDraft((d) => ({ ...d, building: e.target.value }))} />
                        </td>
                        <td className="px-3 py-2">
                          <Select value={draft.type} onValueChange={(v) => setDraft((d) => ({ ...d, type: v as RoomType }))}>
                            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {ROOM_TYPES.map((t) => (
                                <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                          <Button size="sm" onClick={() => saveEdit(room.id)}>Save</Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2 font-medium text-foreground">{room.name}</td>
                        <td className="px-3 py-2 text-muted-foreground">{room.building}</td>
                        <td className="px-3 py-2 text-muted-foreground capitalize">{room.room_type.replace("_", " ")}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {confirmDelete === room.id ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">Delete, with its schedule?</span>
                              <Button size="sm" variant="destructive" onClick={() => deleteRoom(room.id)}>Yes</Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>No</Button>
                            </span>
                          ) : (
                            <span className="inline-flex gap-1">
                              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(room)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => setConfirmDelete(room.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </span>
                          )}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
