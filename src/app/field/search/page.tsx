import Link from "next/link";
import { resolveUserId } from "@/lib/auth/scoping";
import { MobileSearchPanel } from "@/components/mobile/mobile-search";

export const dynamic = "force-dynamic";

export default async function FieldSearchPage() {
  const userId = await resolveUserId();

  return (
    <div className="page-container page-section max-w-lg mx-auto overflow-x-hidden">
      <Link href="/field" className="text-sm text-muted-foreground hover:text-primary">
        ← Field dashboard
      </Link>
      <h1 className="text-xl font-bold mt-2 mb-4">Mobile search</h1>
      <MobileSearchPanel userId={userId} />
    </div>
  );
}
