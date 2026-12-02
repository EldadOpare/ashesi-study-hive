import { FlaskConical, Presentation, Sofa, Building2, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Room } from "@/lib/types";

const TYPE_ICON: Record<Room["room_type"], typeof Building2> = {
  classroom: Presentation,
  lab: FlaskConical,
  hall: Building2,
  study_room: Sofa,
  other: Building2,
};

const TYPE_LABELS: Record<Room["room_type"], string> = {
  classroom: "Classroom",
  lab: "Lab",
  hall: "Hall",
  study_room: "Study room",
  other: "Space",
};

export function RoomCard({ room }: { room: Room }) {
  const Icon = TYPE_ICON[room.room_type];

  return (
    <Card className="overflow-hidden transition-all duration-200 hover:shadow-lg border border-border hover:border-primary/50">
      <div className="relative h-32 bg-gradient-to-br from-primary/10 to-accent flex items-center justify-center">
        <Icon className="h-10 w-10 text-primary/40" />
      </div>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-1.5">
          <h3 className="font-display text-lg text-foreground leading-tight">{room.name}</h3>
          <span className="text-[10px] font-medium bg-primary/10 text-primary rounded-full px-2 py-0.5 shrink-0 ml-2">
            {TYPE_LABELS[room.room_type]}
          </span>
        </div>
        <p className="flex items-center text-sm text-muted-foreground">
          <MapPin className="w-3.5 h-3.5 mr-1.5 shrink-0" />
          {room.building}
        </p>
      </CardContent>
    </Card>
  );
}
