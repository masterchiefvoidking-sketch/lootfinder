"use client";

import { useState } from "react";
import { toggleDocumentAction } from "@/app/actions";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function DocumentChecklist({
  documents,
}: {
  documents: { id: string; title: string; docType: string; isRequired: boolean; isCompleted: boolean }[];
}) {
  const router = useRouter();

  async function toggle(id: string, completed: boolean) {
    await toggleDocumentAction(id, completed);
    router.refresh();
  }

  const completed = documents.filter((d) => d.isCompleted).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Document Checklist ({completed}/{documents.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={doc.isCompleted}
                onChange={(e) => toggle(doc.id, e.target.checked)}
                className="rounded"
              />
              <span className={doc.isCompleted ? "line-through text-muted-foreground" : ""}>
                {doc.title}
                {doc.isRequired && <span className="text-red-500 ml-1">*</span>}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
