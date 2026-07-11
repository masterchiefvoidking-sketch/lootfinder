import { resolveUserId } from "@/lib/auth/scoping";
import {
  getAllProfiles,
  getProfileById,
  getActiveProfile,
  seedDefaultProfilesIfEmpty,
} from "@/lib/services/profile";
import { ProfileForm } from "@/components/profile/profile-form";
import { ProfileSwitcher } from "@/components/profile/profile-switcher";
import { parseJsonArray } from "@/lib/utils";
import { PROFILE_TYPE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

function profileToFormInitial(profile: NonNullable<Awaited<ReturnType<typeof getProfileById>>>) {
  return {
    id: profile.id,
    name: profile.name || PROFILE_TYPE_LABELS[profile.profileType] || profile.profileType,
    profileType: profile.profileType,
    location: profile.location,
    businessType: profile.businessType,
    industry: profile.industry,
    personalInterests: parseJsonArray(profile.personalInterests).join(", "),
    businessInterests: parseJsonArray(profile.businessInterests).join(", "),
    equipmentNeeds: parseJsonArray(profile.equipmentNeeds).join(", "),
    vehicleNeeds: parseJsonArray(profile.vehicleNeeds).join(", "),
    propertyGoals: profile.propertyGoals || profile.homePropertyGoals,
    homeImprovementNeeds: parseJsonArray(profile.homeImprovementNeeds).join(", "),
    homePropertyGoals: profile.homePropertyGoals,
    constructionInterests: parseJsonArray(profile.constructionInterests).join(", "),
    grantEligibilityTags: parseJsonArray(profile.grantEligibilityTags).join(", "),
    incomeRange: profile.incomeRange ?? undefined,
    creditComfort: profile.creditComfort,
    willingnessForms: profile.willingnessForms,
    maxPaperworkTolerance: profile.maxPaperworkTolerance,
    maxContractTolerance: profile.maxContractTolerance,
    preferredCategories: parseJsonArray(profile.preferredCategories).join(", "),
    excludedCategories: parseJsonArray(profile.excludedCategories).join(", "),
    preferredEffortLevel: profile.preferredEffortLevel,
    minimumEstimatedValue: profile.minimumEstimatedValue,
    localRadiusMiles: profile.localRadiusMiles,
    businessStage: profile.businessStage,
    maxEffortLevel: profile.maxEffortLevel,
    trades: parseJsonArray(profile.trades).join(", "),
    licenses: parseJsonArray(profile.licenses).join(", "),
    statesServed: parseJsonArray(profile.statesServed).join(", "),
    naicsCodes: parseJsonArray(profile.naicsCodes).join(", "),
    certifications: parseJsonArray(profile.certifications).join(", "),
    employeeCount: profile.employeeCount,
    fleetSize: profile.fleetSize,
    preferredManufacturers: parseJsonArray(profile.preferredManufacturers).join(", "),
    preferredSuppliers: parseJsonArray(profile.preferredSuppliers).join(", "),
    targetProjectSizeMin: profile.targetProjectSizeMin,
    targetProjectSizeMax: profile.targetProjectSizeMax,
  };
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const userId = await resolveUserId();
  await seedDefaultProfilesIfEmpty(userId);
  const { id } = await searchParams;
  const profiles = await getAllProfiles(userId);
  const active = await getActiveProfile(userId);
  const selected = id ? await getProfileById(id, userId) : active ?? profiles[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your Profiles</h1>
        <p className="text-sm text-muted-foreground">
          LootFinder matches opportunities to your active profile. Switch profiles for different situations.
        </p>
      </div>

      <ProfileSwitcher
        profiles={profiles.map((p) => ({
          id: p.id,
          name: p.name || PROFILE_TYPE_LABELS[p.profileType],
          profileType: p.profileType,
          isActive: p.isActive,
          location: p.location,
        }))}
        selectedId={selected?.id}
      />

      {selected ? (
        <ProfileForm initial={profileToFormInitial(selected)} />
      ) : (
        <p className="text-muted-foreground text-sm">Create a profile to start matching opportunities.</p>
      )}
    </div>
  );
}
