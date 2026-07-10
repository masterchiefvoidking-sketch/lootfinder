import Link from "next/link";
import { FileImportForm } from "@/components/connectors/file-import-form";
import { SUPPORTED_FILE_TYPES } from "@/lib/connectors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MAPPING_CHAIN_EXAMPLES } from "@/lib/connectors/mapping";
import { Upload, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default function FileImportPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
      <div>
        <Link href="/integrations" className="text-sm text-primary hover:underline flex items-center gap-1 mb-2">
          <ArrowLeft className="h-3 w-3" /> Integration Hub
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Upload className="h-6 w-6 text-primary" />
          File Import
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Import data from CSV, Excel, JSON, XML, PDF, images, Markdown, and ZIP archives.
          All imports go through the review queue — no silent overwrites.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload File</CardTitle>
        </CardHeader>
        <CardContent>
          <FileImportForm />
          <p className="text-xs text-muted-foreground mt-3">
            Supported: {SUPPORTED_FILE_TYPES.join(", ")}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data Mapping Examples</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {MAPPING_CHAIN_EXAMPLES.map((chain) => (
            <p key={chain.from} className="text-sm text-muted-foreground">
              {chain.from} → {chain.through} → {chain.to}
            </p>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
