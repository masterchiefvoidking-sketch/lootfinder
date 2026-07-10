"use client";

import { useRouter } from "next/navigation";
import { addLinkAttachmentAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Paperclip, ExternalLink } from "lucide-react";
import { useState } from "react";

interface Attachment {
  id: string;
  filename: string;
  mimeType: string;
  storagePath: string;
  linkUrl: string | null;
  type: string;
}

export function AttachmentsPanel({
  opportunityId,
  attachments,
}: {
  opportunityId: string;
  attachments: Attachment[];
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");

  async function addLink(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    await addLinkAttachmentAction(opportunityId, url, label || url);
    setUrl("");
    setLabel("");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Paperclip className="h-4 w-4" />
          Attachments
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <form onSubmit={addLink} className="space-y-2">
          <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label" />
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." type="url" />
          <Button type="submit" size="sm" variant="outline">
            Add Link
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">
          Supports PDF, DOCX, images, CSV, ZIP, and links. Upload via link reference for MVP.
        </p>
        <ul className="space-y-2">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">{a.type}</Badge>
                <span>{a.filename}</span>
              </div>
              {(a.linkUrl || a.storagePath) && (
                <a
                  href={a.linkUrl ?? a.storagePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
