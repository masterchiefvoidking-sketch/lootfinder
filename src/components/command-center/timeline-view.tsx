import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { History } from "lucide-react";
import { EmptyState } from "@/components/ux/empty-state";

const EVENT_LABELS: Record<string, string> = {
  CREATED: "Created",
  IMPORTED: "Imported",
  EDITED: "Edited",
  SCORE_UPDATED: "Score Updated",
  RISK_UPDATED: "Risk Updated",
  STATUS_CHANGED: "Status Changed",
  REMINDER_CREATED: "Reminder Created",
  DOCUMENT_ADDED: "Document Added",
  APPLICATION_SUBMITTED: "Application Submitted",
  WON: "Won",
  ARCHIVED: "Archived",
  NOTE_ADDED: "Note",
  TAG_ADDED: "Tag Added",
  CHECKLIST_UPDATED: "Checklist Updated",
  BATCH_ACTION: "Batch Action",
};

interface TimelineEvent {
  id: string;
  type: string;
  description: string;
  createdAt: Date;
}

export function TimelineView({ events }: { events: TimelineEvent[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="h-4 w-4" />
          History Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            icon={History}
            title="No history yet"
            description="Actions on this opportunity — notes, status changes, documents — will appear here."
          />
        ) : (
          <ol className="relative border-l border-border ml-2 space-y-4">
            {events.map((event) => (
              <li key={event.id} className="ml-4">
                <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-primary bg-background" />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {EVENT_LABELS[event.type] ?? event.type.replace(/\./g, " › ").replace(/_/g, " ")}
                  </Badge>
                  <time className="text-xs text-muted-foreground">
                    {event.createdAt.toLocaleString()}
                  </time>
                </div>
                <p className="text-sm mt-1">{event.description}</p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
