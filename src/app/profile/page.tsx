import { getProfile } from "@/lib/services/opportunity";
import { ProfileForm } from "@/components/profile/profile-form";
import { parseJsonArray } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await getProfile();

  const initial = profile
    ? {
        location: profile.location,
        businessType: profile.businessType,
        industry: profile.industry,
        incomeRange: profile.incomeRange ?? undefined,
        creditComfort: profile.creditComfort,
        willingnessForms: profile.willingnessForms,
        businessStage: profile.businessStage,
        equipmentNeeds: parseJsonArray(profile.equipmentNeeds).join(", "),
        vehicleNeeds: parseJsonArray(profile.vehicleNeeds).join(", "),
        homePropertyGoals: profile.homePropertyGoals,
        constructionInterests: parseJsonArray(profile.constructionInterests).join(", "),
        grantEligibilityTags: parseJsonArray(profile.grantEligibilityTags).join(", "),
        maxEffortLevel: profile.maxEffortLevel,
      }
    : undefined;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your Profile</h1>
        <p className="text-sm text-muted-foreground">
          LootFinder uses your profile to match and score opportunities. Better profile = better loot scores.
        </p>
      </div>
      <ProfileForm initial={initial} />
    </div>
  );
}
