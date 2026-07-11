import { z } from "zod";

export const opportunitySchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  category: z.enum([
    "GRANTS",
    "LOANS",
    "REBATES",
    "FREEBIES",
    "MARKETPLACE_DEALS",
    "AUCTIONS",
    "LIQUIDATION",
    "CONTRACTOR_SUPPLIES",
    "BUSINESS_FUNDING",
    "LOCAL_PROGRAMS",
    "TAX_CREDITS",
    "DISCOUNTS",
    "TOOLS_EQUIPMENT",
    "VEHICLES_TRAILERS",
    "HOUSING_PROPERTY",
  ]),
  summary: z.string().min(10, "Summary must be at least 10 characters"),
  estimatedValue: z.coerce.number().min(0),
  effortLevel: z.enum(["MINIMAL", "LOW", "MEDIUM", "HIGH", "EXTREME"]),
  deadline: z.string().optional(),
  locationLimits: z.string().optional(),
  eligibility: z.string().optional(),
  sourceUrl: z.string().url().optional().or(z.literal("")),
  recommendedAction: z.string().optional(),
  competitionLevel: z.coerce.number().min(1).max(10).optional(),
  paperworkBurden: z.coerce.number().min(1).max(10).optional(),
  contractBurden: z.coerce.number().min(1).max(10).optional(),
  upfrontCost: z.coerce.number().min(0).optional(),
  scamRisk: z.coerce.number().min(1).max(10).optional(),
  repeatability: z.coerce.number().min(1).max(10).optional(),
  isOfficialSource: z.coerce.boolean().optional(),
  hasVerifiedOrg: z.coerce.boolean().optional(),
  requiresUpfrontFee: z.coerce.boolean().optional(),
  hasVagueTerms: z.coerce.boolean().optional(),
  requiresSensitiveInfo: z.coerce.boolean().optional(),
  hasHiddenSubscription: z.coerce.boolean().optional(),
  hasLongContract: z.coerce.boolean().optional(),
  requiresPersonalGuarantee: z.coerce.boolean().optional(),
  predatoryApr: z.coerce.boolean().optional(),
  fakeGrantLanguage: z.coerce.boolean().optional(),
  sourceId: z.string().optional(),
});

export const importOpportunitySchema = z.object({
  opportunities: z.array(opportunitySchema).min(1),
});

export const profileSchema = z.object({
  name: z.string().optional(),
  profileType: z
    .enum([
      "PERSONAL",
      "CONSTRUCTION_BUSINESS",
      "PROPERTY_REAL_ESTATE",
      "FAMILY_HOME",
      "FUTURE_COMPANY",
    ])
    .optional(),
  location: z.string().min(1, "Location is required"),
  businessType: z.string().optional(),
  industry: z.string().optional(),
  personalInterests: z.array(z.string()).optional(),
  businessInterests: z.array(z.string()).optional(),
  equipmentNeeds: z.array(z.string()).optional(),
  vehicleNeeds: z.array(z.string()).optional(),
  propertyGoals: z.string().optional(),
  homeImprovementNeeds: z.array(z.string()).optional(),
  homePropertyGoals: z.string().optional(),
  constructionInterests: z.array(z.string()).optional(),
  grantEligibilityTags: z.array(z.string()).optional(),
  incomeRange: z
    .enum(["UNDER_50K", "RANGE_50K_100K", "RANGE_100K_250K", "OVER_250K", "PREFER_NOT_SAY"])
    .optional(),
  creditComfort: z.enum(["AVOID_DEBT", "LOW", "MODERATE", "COMFORTABLE"]).optional(),
  willingnessForms: z.enum(["MINIMAL", "LOW", "MEDIUM", "HIGH", "EXTREME"]).optional(),
  maxPaperworkTolerance: z.enum(["MINIMAL", "LOW", "MEDIUM", "HIGH", "EXTREME"]).optional(),
  maxContractTolerance: z.enum(["MINIMAL", "LOW", "MEDIUM", "HIGH", "EXTREME"]).optional(),
  preferredCategories: z
    .array(
      z.enum([
        "GRANTS",
        "LOANS",
        "REBATES",
        "FREEBIES",
        "MARKETPLACE_DEALS",
        "AUCTIONS",
        "LIQUIDATION",
        "CONTRACTOR_SUPPLIES",
        "BUSINESS_FUNDING",
        "LOCAL_PROGRAMS",
        "TAX_CREDITS",
        "DISCOUNTS",
        "TOOLS_EQUIPMENT",
        "VEHICLES_TRAILERS",
        "HOUSING_PROPERTY",
      ])
    )
    .optional(),
  excludedCategories: z
    .array(
      z.enum([
        "GRANTS",
        "LOANS",
        "REBATES",
        "FREEBIES",
        "MARKETPLACE_DEALS",
        "AUCTIONS",
        "LIQUIDATION",
        "CONTRACTOR_SUPPLIES",
        "BUSINESS_FUNDING",
        "LOCAL_PROGRAMS",
        "TAX_CREDITS",
        "DISCOUNTS",
        "TOOLS_EQUIPMENT",
        "VEHICLES_TRAILERS",
        "HOUSING_PROPERTY",
      ])
    )
    .optional(),
  preferredEffortLevel: z.enum(["MINIMAL", "LOW", "MEDIUM", "HIGH", "EXTREME"]).optional(),
  minimumEstimatedValue: z.coerce.number().min(0).optional(),
  localRadiusMiles: z.coerce.number().min(0).max(500).optional(),
  businessStage: z.enum(["IDEA", "STARTUP", "GROWING", "ESTABLISHED", "SOLO"]).optional(),
  maxEffortLevel: z.enum(["MINIMAL", "LOW", "MEDIUM", "HIGH", "EXTREME"]).optional(),
  trades: z.array(z.string()).optional(),
  licenses: z.array(z.string()).optional(),
  statesServed: z.array(z.string()).optional(),
  naicsCodes: z.array(z.string()).optional(),
  certifications: z.array(z.string()).optional(),
  employeeCount: z.coerce.number().min(0).optional().nullable(),
  fleetSize: z.coerce.number().min(0).optional(),
  preferredManufacturers: z.array(z.string()).optional(),
  preferredSuppliers: z.array(z.string()).optional(),
  targetProjectSizeMin: z.coerce.number().min(0).optional().nullable(),
  targetProjectSizeMax: z.coerce.number().min(0).optional().nullable(),
});

export const pipelineStageSchema = z.enum([
  "NEW",
  "REVIEWED",
  "INTERESTED",
  "RESEARCHING",
  "APPLYING",
  "WAITING",
  "WON",
  "LOST",
  "ARCHIVED",
]);

/** @deprecated use pipelineStageSchema */
export const savedLootStatusSchema = pipelineStageSchema;

export type OpportunityFormData = z.infer<typeof opportunitySchema>;
export type ProfileFormData = z.infer<typeof profileSchema>;

export const manualDraftSchema = z.object({
  title: z.string().min(3),
  category: z.enum([
    "GRANTS", "LOANS", "REBATES", "FREEBIES", "MARKETPLACE_DEALS", "AUCTIONS",
    "LIQUIDATION", "CONTRACTOR_SUPPLIES", "BUSINESS_FUNDING", "LOCAL_PROGRAMS",
    "TAX_CREDITS", "DISCOUNTS", "TOOLS_EQUIPMENT", "VEHICLES_TRAILERS", "HOUSING_PROPERTY",
  ]),
  summary: z.string().min(10).optional(),
  estimatedValue: z.coerce.number().min(0).optional(),
  deadline: z.string().optional(),
  eligibility: z.string().optional(),
  sourceUrl: z.string().url().optional().or(z.literal("")),
  locationLimits: z.string().optional(),
});

export const urlCaptureSchema = z.object({
  url: z.string().url("Valid URL required"),
  title: z.string().optional(),
  summary: z.string().optional(),
  category: z.enum([
    "GRANTS", "LOANS", "REBATES", "FREEBIES", "MARKETPLACE_DEALS", "AUCTIONS",
    "LIQUIDATION", "CONTRACTOR_SUPPLIES", "BUSINESS_FUNDING", "LOCAL_PROGRAMS",
    "TAX_CREDITS", "DISCOUNTS", "TOOLS_EQUIPMENT", "VEHICLES_TRAILERS", "HOUSING_PROPERTY",
  ]).optional(),
  estimatedValue: z.coerce.number().min(0).optional(),
  deadline: z.string().optional(),
  eligibility: z.string().optional(),
});

export const savedSearchSchema = z.object({
  name: z.string().min(2),
  url: z.string().url(),
  notes: z.string().optional(),
  reminderNotes: z.string().optional(),
  sourceId: z.string().optional(),
});
