import { FlaskConical, Presentation, Sofa, Building2, MapPin, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Room } from "@/lib/types";
import type { RoomStatus } from "@/lib/status";
import { cn } from "@/lib/utils";

const TYPE_ICON: Record<Room["room_type"], typeof Building2> = {
  classroom: Presentation,
  lab: FlaskConical,
  hall: Building2,
  study_room: Sofa,
  other: Building2,
};

const STATUS_STYLE: Record<RoomStatus["kind"], { label: string; badge: string }> = {
  free: { label: "Free", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  soon: { label: "Ending soon", badge: "bg-orange-50 text-orange-600 border-orange-200" },
  busy: { label: "Busy", badge: "bg-red-50 text-red-600 border-red-200" },
};

export function RoomCard({ room, status }: { room: Room; status: RoomStatus }) {
  const Icon = TYPE_ICON[room.room_type];
  const style = STATUS_STYLE[status.kind];

  return (
    <Card
      className={cn(
        "group relative p-5 shadow-sm transition-all hover:shadow-md hover:border-primary/40",
        status.kind !== "free" && "opacity-90",
      )}
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-display font-bold text-lg text-foreground leading-tight">{room.name}</h3>
          <div className="flex items-center text-sm text-muted-foreground mt-1">
            <MapPin className="w-3.5 h-3.5 mr-1 shrink-0" />
            {room.building}
          </div>
        </div>
        <Badge variant="outline" className={cn("capitalize shrink-0", style.badge)}>
          {style.label}
        </Badge>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center text-sm">
          <Icon className="w-4 h-4 mr-2 text-primary/70 shrink-0" />
          <span className="capitalize text-muted-foreground">{room.room_type.replace("_", " ")}</span>
        </div>
        <div className="flex items-center text-sm">
          <Clock className="w-4 h-4 mr-2 text-primary/70 shrink-0" />
          <span className="font-medium text-foreground">{status.label}</span>
        </div>
      </div>

      {status.occupant && (
        <p className="mt-3 text-xs text-muted-foreground border-t border-border pt-2">{status.occupant}</p>
      )}
    </Card>
  );
}
