"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadDocumentAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload } from "lucide-react";

const DOC_TYPES = [
  "INSURANCE_CERTIFICATE", "TAX_DOCUMENT", "W9", "BUSINESS_REGISTRATION",
  "QUOTE", "INVOICE", "RECEIPT", "LICENSE", "PERMIT", "FINANCIAL_STATEMENT",
];

export function DocumentUploadForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState("OTHER");
  const [expiration, setExpiration] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await uploadDocumentAction({
      title: title.trim(),
      docType,
      expirationDate: expiration || undefined,
    });
    setTitle("");
    setExpiration("");
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4 mr-1.5" />
        Upload Document
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Upload Document</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
          <Input placeholder="Document title" value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 min-w-[200px]" required />
          <select
            className="h-9 rounded-md border border-border bg-background px-2 text-sm"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
          >
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
            ))}
          </select>
          <Input type="date" value={expiration} onChange={(e) => setExpiration(e.target.value)} className="w-40" placeholder="Expiration" />
          <Button type="submit" size="sm">Save</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
        </form>
        <p className="text-xs text-muted-foreground mt-2">
          Sensitive documents are flagged automatically. LootFinder never shares or submits documents without your approval.
        </p>
      </CardContent>
    </Card>
  );
}
