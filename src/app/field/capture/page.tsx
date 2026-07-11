import Link from "next/link";
import { OfflineProvider } from "@/components/mobile/offline-provider";
import { FieldCaptureHub } from "@/components/mobile/field-capture-hub";

export const dynamic = "force-dynamic";

export default async function FieldCapturePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;

  return (
    <OfflineProvider>
      <div className="page-container page-section max-w-lg mx-auto overflow-x-hidden">
        <div className="mb-4">
          <Link href="/field" className="text-sm text-muted-foreground hover:text-primary">
            ← Field dashboard
          </Link>
          <h1 className="text-xl font-bold mt-2">Field capture</h1>
          <p className="text-sm text-muted-foreground">Photos, receipts, voice, and scans — originals preserved.</p>
        </div>
        <FieldCaptureHub mode={mode ?? "photo"} />
      </div>
    </OfflineProvider>
  );
}
