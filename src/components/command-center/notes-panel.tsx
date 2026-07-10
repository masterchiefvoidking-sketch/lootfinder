"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createNoteAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StickyNote } from "lucide-react";

interface Note {
  id: string;
  content: string;
  isPinned: boolean;
  isPrivate: boolean;
  createdAt: Date;
}

export function NotesPanel({
  opportunityId,
  notes: initial,
}: {
  opportunityId: string;
  notes: Note[];
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setLoading(true);
    await createNoteAction(opportunityId, content, { isPinned });
    setContent("");
    setLoading(false);
    router.refresh();
  }

  const sorted = [...initial].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <StickyNote className="h-4 w-4" />
          Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-2">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Add a note..."
            rows={3}
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
              Pin note
            </label>
            <Button type="submit" size="sm" disabled={loading}>
              {loading ? "Saving..." : "Add Note"}
            </Button>
          </div>
        </form>
        <div className="space-y-3">
          {sorted.map((note) => (
            <div key={note.id} className="rounded-md border border-border p-3 text-sm">
              <div className="flex gap-2 mb-1">
                {note.isPinned && <Badge variant="secondary" className="text-[10px]">Pinned</Badge>}
                {note.isPrivate && <Badge variant="outline" className="text-[10px]">Private</Badge>}
              </div>
              <p className="whitespace-pre-wrap">{note.content}</p>
              <p className="text-xs text-muted-foreground mt-2">
                {new Date(note.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
