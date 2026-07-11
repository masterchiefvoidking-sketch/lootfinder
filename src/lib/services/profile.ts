import { prisma } from "@/lib/prisma";
import { parseJsonArray, stringifyJsonArray } from "@/lib/utils";
import { resolveUserId, forbidden } from "@/lib/auth/scoping";
import { auditSensitiveMutation } from "@/lib/auth/audit";
import type { ProfileFormData } from "@/lib/validations";
import type { ProfileForMatching } from "@/lib/matching";
import type { OpportunityCategory, ProfileType } from "@/generated/prisma/client";

export const PROFILE_TYPE_LABELS: Record<ProfileType, string> = {
  PERSONAL: "Personal",
  CONSTRUCTION_BUSINESS: "Construction Business",
  PROPERTY_REAL_ESTATE: "Property / Real Estate",
  FAMILY_HOME: "Family / Home",
  FUTURE_COMPANY: "Future Company",
};

export const DEFAULT_PROFILE_TEMPLATES: {
  profileType: ProfileType;
  name: string;
  defaults: Partial<ProfileFormData>;
}[] = [
  {
    profileType: "PERSONAL",
    name: "Personal",
    defaults: {
      preferredCategories: ["REBATES", "TAX_CREDITS", "DISCOUNTS", "FREEBIES"],
      maxEffortLevel: "LOW",
      creditComfort: "AVOID_DEBT",
    },
  },
  {
    profileType: "CONSTRUCTION_BUSINESS",
    name: "Construction Business",
    defaults: {
      businessType: "General Contractor",
      industry: "Construction",
      businessStage: "GROWING",
      preferredCategories: ["TOOLS_EQUIPMENT", "CONTRACTOR_SUPPLIES", "VEHICLES_TRAILERS", "LOANS", "GRANTS"],
      equipmentNeeds: ["excavator", "skid steer"],
      constructionInterests: ["concrete", "framing"],
      grantEligibilityTags: ["small business", "contractor"],
    },
  },
  {
    profileType: "PROPERTY_REAL_ESTATE",
    name: "Property / Real Estate",
    defaults: {
      industry: "Real Estate",
      preferredCategories: ["HOUSING_PROPERTY", "AUCTIONS", "LOANS", "LOCAL_PROGRAMS"],
      propertyGoals: "Acquire investment property",
      homePropertyGoals: "Investment and rental properties",
    },
  },
  {
    profileType: "FAMILY_HOME",
    name: "Family / Home",
    defaults: {
      preferredCategories: ["REBATES", "TAX_CREDITS", "HOUSING_PROPERTY", "LOCAL_PROGRAMS"],
      homeImprovementNeeds: ["HVAC", "insulation", "solar"],
      propertyGoals: "Energy efficiency and home upgrades",
      maxEffortLevel: "MEDIUM",
    },
  },
  {
    profileType: "FUTURE_COMPANY",
    name: "Future Company",
    defaults: {
      businessStage: "IDEA",
      preferredCategories: ["GRANTS", "BUSINESS_FUNDING", "LOANS", "LOCAL_PROGRAMS"],
      businessInterests: ["startup funding", "incubator programs"],
      grantEligibilityTags: ["startup", "entrepreneur"],
    },
  },
];

function parseCategories(value: string): OpportunityCategory[] {
  return parseJsonArray(value) as OpportunityCategory[];
}

export function profileToMatchingInput(profile: {
  id?: string;
  name: string;
  profileType: string;
  location: string;
  businessType: string;
  industry: string;
  personalInterests: string;
  businessInterests: string;
  equipmentNeeds: string;
  vehicleNeeds: string;
  propertyGoals: string;
  homeImprovementNeeds: string;
  homePropertyGoals: string;
  constructionInterests: string;
  grantEligibilityTags: string;
  creditComfort: string;
  willingnessForms: string;
  maxPaperworkTolerance: string;
  maxContractTolerance: string;
  preferredCategories: string;
  excludedCategories: string;
  preferredEffortLevel: string;
  minimumEstimatedValue: number;
  localRadiusMiles: number;
  businessStage: string;
  maxEffortLevel: string;
  trades?: string;
  licenses?: string;
  statesServed?: string;
  naicsCodes?: string;
  certifications?: string;
  employeeCount?: number | null;
  fleetSize?: number;
  preferredManufacturers?: string;
  preferredSuppliers?: string;
  targetProjectSizeMin?: number | null;
  targetProjectSizeMax?: number | null;
}): ProfileForMatching {
  return {
    id: profile.id,
    name: profile.name,
    profileType: profile.profileType,
    location: profile.location,
    businessType: profile.businessType,
    industry: profile.industry,
    personalInterests: parseJsonArray(profile.personalInterests),
    businessInterests: parseJsonArray(profile.businessInterests),
    equipmentNeeds: parseJsonArray(profile.equipmentNeeds),
    vehicleNeeds: parseJsonArray(profile.vehicleNeeds),
    propertyGoals: profile.propertyGoals || profile.homePropertyGoals,
    homeImprovementNeeds: parseJsonArray(profile.homeImprovementNeeds),
    homePropertyGoals: profile.homePropertyGoals,
    constructionInterests: parseJsonArray(profile.constructionInterests),
    grantEligibilityTags: parseJsonArray(profile.grantEligibilityTags),
    creditComfort: profile.creditComfort,
    willingnessForms: profile.willingnessForms as ProfileForMatching["willingnessForms"],
    maxPaperworkTolerance: profile.maxPaperworkTolerance as ProfileForMatching["maxPaperworkTolerance"],
    maxContractTolerance: profile.maxContractTolerance as ProfileForMatching["maxContractTolerance"],
    preferredCategories: parseCategories(profile.preferredCategories),
    excludedCategories: parseCategories(profile.excludedCategories),
    preferredEffortLevel: profile.preferredEffortLevel as ProfileForMatching["preferredEffortLevel"],
    minimumEstimatedValue: profile.minimumEstimatedValue,
    localRadiusMiles: profile.localRadiusMiles,
    businessStage: profile.businessStage as ProfileForMatching["businessStage"],
    maxEffortLevel: profile.maxEffortLevel as ProfileForMatching["maxEffortLevel"],
    trades: parseJsonArray(profile.trades ?? "[]"),
    licenses: parseJsonArray(profile.licenses ?? "[]"),
    statesServed: parseJsonArray(profile.statesServed ?? "[]"),
    naicsCodes: parseJsonArray(profile.naicsCodes ?? "[]"),
    certifications: parseJsonArray(profile.certifications ?? "[]"),
    employeeCount: profile.employeeCount ?? null,
    fleetSize: profile.fleetSize ?? 0,
    preferredManufacturers: parseJsonArray(profile.preferredManufacturers ?? "[]"),
    preferredSuppliers: parseJsonArray(profile.preferredSuppliers ?? "[]"),
    targetProjectSizeMin: profile.targetProjectSizeMin ?? null,
    targetProjectSizeMax: profile.targetProjectSizeMax ?? null,
  };
}

function formToDbPayload(data: ProfileFormData) {
  return {
    name: data.name ?? "",
    profileType: data.profileType ?? "PERSONAL",
    location: data.location,
    businessType: data.businessType ?? "",
    industry: data.industry ?? "",
    personalInterests: stringifyJsonArray(data.personalInterests ?? []),
    businessInterests: stringifyJsonArray(data.businessInterests ?? []),
    equipmentNeeds: stringifyJsonArray(data.equipmentNeeds ?? []),
    vehicleNeeds: stringifyJsonArray(data.vehicleNeeds ?? []),
    propertyGoals: data.propertyGoals ?? data.homePropertyGoals ?? "",
    homeImprovementNeeds: stringifyJsonArray(data.homeImprovementNeeds ?? []),
    homePropertyGoals: data.homePropertyGoals ?? data.propertyGoals ?? "",
    constructionInterests: stringifyJsonArray(data.constructionInterests ?? []),
    grantEligibilityTags: stringifyJsonArray(data.grantEligibilityTags ?? []),
    incomeRange: data.incomeRange ?? null,
    creditComfort: data.creditComfort ?? "MODERATE",
    willingnessForms: data.willingnessForms ?? "MEDIUM",
    maxPaperworkTolerance: data.maxPaperworkTolerance ?? "MEDIUM",
    maxContractTolerance: data.maxContractTolerance ?? "MEDIUM",
    preferredCategories: stringifyJsonArray(data.preferredCategories ?? []),
    excludedCategories: stringifyJsonArray(data.excludedCategories ?? []),
    preferredEffortLevel: data.preferredEffortLevel ?? "MEDIUM",
    minimumEstimatedValue: data.minimumEstimatedValue ?? 0,
    localRadiusMiles: data.localRadiusMiles ?? 50,
    businessStage: data.businessStage ?? "STARTUP",
    maxEffortLevel: data.maxEffortLevel ?? "MEDIUM",
    trades: stringifyJsonArray(data.trades ?? []),
    licenses: stringifyJsonArray(data.licenses ?? []),
    statesServed: stringifyJsonArray(data.statesServed ?? []),
    naicsCodes: stringifyJsonArray(data.naicsCodes ?? []),
    certifications: stringifyJsonArray(data.certifications ?? []),
    employeeCount: data.employeeCount ?? null,
    fleetSize: data.fleetSize ?? 0,
    preferredManufacturers: stringifyJsonArray(data.preferredManufacturers ?? []),
    preferredSuppliers: stringifyJsonArray(data.preferredSuppliers ?? []),
    targetProjectSizeMin: data.targetProjectSizeMin ?? null,
    targetProjectSizeMax: data.targetProjectSizeMax ?? null,
  };
}

export async function getAllProfiles(userId: string) {
  return prisma.userProfile.findMany({
    where: { userId },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}

export async function getActiveProfile(userId: string) {
  return prisma.userProfile.findFirst({ where: { userId, isActive: true } });
}

export async function getActiveProfileForMatching(
  userId?: string,
): Promise<ProfileForMatching | undefined> {
  const uid = userId ?? (await resolveUserId());
  const profile = await getActiveProfile(uid);
  if (!profile) return undefined;
  return profileToMatchingInput(profile);
}

export async function getProfileById(id: string, userId: string) {
  const profile = await prisma.userProfile.findFirst({ where: { id, userId } });
  return profile;
}

export async function setActiveProfile(id: string, userId: string) {
  const profile = await prisma.userProfile.findFirst({ where: { id, userId } });
  if (!profile) forbidden();

  await prisma.$transaction([
    prisma.userProfile.updateMany({ where: { userId }, data: { isActive: false } }),
    prisma.userProfile.update({ where: { id }, data: { isActive: true } }),
  ]);
  return getProfileById(id, userId);
}

export async function createProfile(data: ProfileFormData, userId: string, setActive = false) {
  const payload = formToDbPayload(data);
  if (setActive) {
    await prisma.userProfile.updateMany({ where: { userId }, data: { isActive: false } });
  }
  return prisma.userProfile.create({
    data: { ...payload, userId, isActive: setActive },
  });
}

export async function updateProfile(id: string, data: ProfileFormData, userId: string) {
  const existing = await prisma.userProfile.findFirst({ where: { id, userId } });
  if (!existing) forbidden();

  return prisma.userProfile.update({
    where: { id },
    data: formToDbPayload(data),
  });
}

export async function deleteProfile(id: string, userId: string) {
  const profile = await getProfileById(id, userId);
  if (!profile) return null;
  const wasActive = profile.isActive;
  await prisma.userProfile.delete({ where: { id } });
  await auditSensitiveMutation(userId, "delete", "profile.delete", "UserProfile", id);
  if (wasActive) {
    const next = await prisma.userProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
    if (next) await setActiveProfile(next.id, userId);
  }
  return profile;
}

export async function seedDefaultProfilesIfEmpty(userId: string) {
  const count = await prisma.userProfile.count({ where: { userId } });
  if (count > 0) return getAllProfiles(userId);

  const created = [];
  for (let i = 0; i < DEFAULT_PROFILE_TEMPLATES.length; i++) {
    const template = DEFAULT_PROFILE_TEMPLATES[i];
    const profile = await createProfile(
      {
        name: template.name,
        profileType: template.profileType,
        location: i === 1 ? "Austin, Texas" : "",
        ...template.defaults,
      } as ProfileFormData,
      userId,
      i === 1,
    );
    created.push(profile);
  }
  return created;
}

export async function upsertProfile(data: ProfileFormData, userId: string, profileId?: string) {
  if (profileId) {
    return updateProfile(profileId, data, userId);
  }
  const existing = await prisma.userProfile.findFirst({ where: { userId } });
  if (existing) {
    return updateProfile(existing.id, data, userId);
  }
  return createProfile(data, userId, true);
}
