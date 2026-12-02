import { FlaskConical, Presentation, DoorOpen, Building2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Room } from "@/lib/types";
import type { RoomStatus } from "@/lib/status";
import { cn } from "@/lib/utils";

const TYPE_ICON: Record<Room["room_type"], typeof Building2> = {
  classroom: Presentation,
  lab: FlaskConical,
  hall: DoorOpen,
  study_room: DoorOpen,
  other: Building2,
};

const STATUS_BADGE: Record<RoomStatus["kind"], { variant: "free" | "soon" | "busy"; dot: string }> = {
  free: { variant: "free", dot: "bg-free" },
  soon: { variant: "soon", dot: "bg-soon" },
  busy: { variant: "busy", dot: "bg-busy" },
};

export function RoomCard({ room, status }: { room: Room; status: RoomStatus }) {
  const Icon = TYPE_ICON[room.room_type];
  const badge = STATUS_BADGE[status.kind];

  return (
    <Card
      className={cn(
        "relative overflow-hidden transition-shadow hover:shadow-md",
        status.kind === "free" && "ring-1 ring-free/20",
      )}
    >
      <span className={cn("absolute left-0 top-0 h-full w-1.5", badge.dot)} />
      <CardContent className="p-4 pl-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="font-display text-sm font-medium leading-tight truncate">{room.name}</p>
              <p className="text-xs text-muted-foreground">{room.building}</p>
            </div>
          </div>
          <Badge variant={badge.variant} className="shrink-0">
            {status.kind === "free" ? "Free" : status.kind === "soon" ? "Soon" : "Busy"}
          </Badge>
        </div>
        <p className="mt-3 text-sm text-foreground/80">{status.label}</p>
        {status.occupant && <p className="mt-0.5 text-xs text-muted-foreground">{status.occupant}</p>}
      </CardContent>
    </Card>
  );
}
