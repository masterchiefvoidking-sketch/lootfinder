import { prisma } from "@/lib/prisma";
import { processOpportunity } from "@/lib/services/opportunity";
import { seedDefaultProfilesIfEmpty } from "@/lib/services/profile";
import { seedSourceIntelligenceForExisting, refreshAllSourceMetrics } from "@/lib/services/source-intelligence";
import { seedWealthFromExistingData } from "@/lib/services/wealth";
import { seedMarketplaceListings } from "@/lib/services/marketplace";
import { seedFundingProjects } from "@/lib/services/funding";
import { seedVaultData } from "@/lib/services/vault";
import { seedDiscoveryData } from "@/lib/services/discovery";
import { seedPlannerProjects } from "@/lib/services/planner";
import { seedOinData } from "@/lib/services/oin";
import { seedEccData } from "@/lib/services/ecc";
import { seedConnectorHub } from "@/lib/services/connectors";
import { seedRadarData } from "@/lib/services/radar";
import { seedVeeData } from "@/lib/services/vee";
import type { OpportunityFormData } from "@/lib/validations";
import { ensureSeedUser } from "@/lib/auth/seed-user";
import { setTestAuthPrincipal } from "@/lib/auth/session";

const sources = [
  { name: "SBA.gov", type: "SBA" as const, url: "https://www.sba.gov", isVerified: true, category: "BUSINESS_FUNDING" as const, collectionMethod: "RSS_FEED" as const, trustLevel: "VERIFIED" as const, geographicScope: "United States", connectorId: "sba-resources" },
  { name: "Grants.gov", type: "GOVERNMENT" as const, url: "https://www.grants.gov", isVerified: true, category: "GRANTS" as const, collectionMethod: "OFFICIAL_API" as const, trustLevel: "VERIFIED" as const, geographicScope: "United States", connectorId: "grants-gov" },
  { name: "Energy Star Rebates", type: "REBATE_PORTAL" as const, url: "https://www.energystar.gov", isVerified: true, category: "REBATES" as const, collectionMethod: "CSV_DOWNLOAD" as const, trustLevel: "HIGH" as const, geographicScope: "US and Canada" },
  { name: "GovDeals", type: "GOVDEALS" as const, url: "https://www.govdeals.com", isVerified: true, category: "AUCTIONS" as const, collectionMethod: "SAVED_SEARCH_URL" as const, trustLevel: "HIGH" as const, geographicScope: "United States", connectorId: "govdeals-saved-search" },
  { name: "Manual Import", type: "MANUAL_IMPORT" as const, isVerified: false, category: "FREEBIES" as const, collectionMethod: "MANUAL_IMPORT" as const, trustLevel: "MEDIUM" as const },
];

const demoOpportunities: OpportunityFormData[] = [
  {
    title: "SBA Microloan — Up to $50K",
    category: "LOANS",
    summary: "Low-interest SBA-backed microloan for small businesses. Fixed rates, up to 6-year terms through certified lenders.",
    estimatedValue: 50000,
    effortLevel: "MEDIUM",
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    locationLimits: "Nationwide — US small businesses",
    eligibility: "Small business owners, startups, sole proprietors with business plan",
    sourceUrl: "https://www.sba.gov/funding-programs/loans/microloans",
    recommendedAction: "Contact your local SBA microlender and prepare business financials.",
    competitionLevel: 5,
    paperworkBurden: 6,
    contractBurden: 4,
    upfrontCost: 0,
    scamRisk: 1,
    repeatability: 3,
    isOfficialSource: true,
    hasVerifiedOrg: true,
  },
  {
    title: "Federal EV Charger Tax Credit — 30%",
    category: "TAX_CREDITS",
    summary: "30% tax credit up to $1,000 for qualified EV charger installation at home or business.",
    estimatedValue: 1000,
    effortLevel: "LOW",
    deadline: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    locationLimits: "United States",
    eligibility: "Property owners installing qualified EV charging equipment",
    sourceUrl: "https://www.irs.gov/credits-deductions",
    recommendedAction: "Install qualified charger, save receipts, claim on tax return.",
    competitionLevel: 3,
    paperworkBurden: 4,
    contractBurden: 2,
    upfrontCost: 0,
    scamRisk: 1,
    repeatability: 2,
    isOfficialSource: true,
    hasVerifiedOrg: true,
  },
  {
    title: "DeWalt Pro Loyalty — 20% Off Next Purchase",
    category: "DISCOUNTS",
    summary: "Registered trade professionals get 20% off one tool purchase through manufacturer loyalty program.",
    estimatedValue: 200,
    effortLevel: "MINIMAL",
    locationLimits: "US and Canada",
    eligibility: "Licensed contractors and trade professionals",
    sourceUrl: "https://www.dewalt.com",
    recommendedAction: "Register trade credentials, apply promo at checkout.",
    competitionLevel: 2,
    paperworkBurden: 2,
    contractBurden: 1,
    upfrontCost: 0,
    scamRisk: 1,
    repeatability: 7,
    isOfficialSource: true,
    hasVerifiedOrg: true,
  },
  {
    title: "City Surplus Auction — Used Fleet Trucks",
    category: "AUCTIONS",
    summary: "Municipal surplus auction featuring decommissioned fleet vehicles. As-is condition, no warranty.",
    estimatedValue: 8000,
    effortLevel: "LOW",
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    locationLimits: "Local pickup required — Austin, TX area",
    eligibility: "Public auction — open to all bidders",
    sourceUrl: "https://www.govdeals.com",
    recommendedAction: "Inspect vehicles in person, set max bid, register on GovDeals.",
    competitionLevel: 6,
    paperworkBurden: 3,
    contractBurden: 2,
    upfrontCost: 0,
    scamRisk: 2,
    repeatability: 5,
    isOfficialSource: true,
    hasVerifiedOrg: true,
  },
  {
    title: "⚠️ SCAM: Government Grant Processing Fee",
    category: "GRANTS",
    summary: "Claims you won a $25,000 federal grant but must pay $299 processing fee to release funds.",
    estimatedValue: 25000,
    effortLevel: "MINIMAL",
    deadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    locationLimits: "Unspecified",
    eligibility: "",
    recommendedAction: "DO NOT PAY. Report as scam.",
    competitionLevel: 1,
    paperworkBurden: 1,
    contractBurden: 1,
    upfrontCost: 299,
    scamRisk: 10,
    repeatability: 1,
    isOfficialSource: false,
    hasVerifiedOrg: false,
    requiresUpfrontFee: true,
    fakeGrantLanguage: true,
    hasVagueTerms: true,
    requiresSensitiveInfo: true,
  },
  {
    title: "Utility Rebate — Heat Pump Installation",
    category: "REBATES",
    summary: "Local utility offers $1,500 rebate for qualifying heat pump installation by certified contractor.",
    estimatedValue: 1500,
    effortLevel: "MEDIUM",
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    locationLimits: "Texas — specific utility service area",
    eligibility: "Residential customers replacing gas furnace with qualifying heat pump",
    sourceUrl: "https://example-utility.com/rebates",
    recommendedAction: "Get quotes from certified installers, submit rebate within 60 days of install.",
    competitionLevel: 4,
    paperworkBurden: 5,
    contractBurden: 3,
    upfrontCost: 0,
    scamRisk: 1,
    repeatability: 2,
    isOfficialSource: true,
    hasVerifiedOrg: true,
  },
];

async function main() {
  console.log("Seeding LootFinder database...");

  const seedUser = await ensureSeedUser();
  const userId = seedUser.id;
  setTestAuthPrincipal({
    userId,
    email: seedUser.email,
    role: seedUser.role,
    name: seedUser.name ?? undefined,
  });

  await prisma.alert.deleteMany();
  await prisma.actionStep.deleteMany();
  await prisma.riskFlag.deleteMany();
  await prisma.opportunityScore.deleteMany();
  await prisma.savedLoot.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.importDraft.deleteMany();
  await prisma.savedSearch.deleteMany();
  await prisma.searchRun.deleteMany();
  await prisma.importBatch.deleteMany();
  await prisma.source.deleteMany();
  await prisma.userProfile.deleteMany();

  const createdSources = await Promise.all(
    sources.map((s) =>
      prisma.source.create({
        data: {
          name: s.name,
          type: s.type,
          url: s.url ?? null,
          isVerified: s.isVerified,
          category: s.category,
          collectionMethod: s.collectionMethod,
          trustLevel: s.trustLevel,
          geographicScope: s.geographicScope ?? "",
          connectorId: s.connectorId ?? null,
          termsRules: "Manual import and official feeds only. No scraping.",
          description: `Demo source: ${s.name}`,
        },
      })
    )
  );

  const sbaSource = createdSources.find((s) => s.type === "SBA");
  const govSource = createdSources.find((s) => s.type === "GOVDEALS");

  await seedDefaultProfilesIfEmpty(userId);

  // Enrich construction profile with demo data
  const constructionProfile = await prisma.userProfile.findFirst({
    where: { profileType: "CONSTRUCTION_BUSINESS" },
  });
  if (constructionProfile) {
    await prisma.userProfile.update({
      where: { id: constructionProfile.id },
      data: {
        location: "Austin, Texas",
        businessType: "General Contractor",
        industry: "Construction",
        incomeRange: "RANGE_100K_250K",
        creditComfort: "MODERATE",
        willingnessForms: "MEDIUM",
        businessStage: "GROWING",
        equipmentNeeds: JSON.stringify(["excavator", "skid steer", "concrete mixer"]),
        vehicleNeeds: JSON.stringify(["trailer", "work truck"]),
        propertyGoals: "Energy efficiency upgrades",
        homePropertyGoals: "Energy efficiency upgrades",
        constructionInterests: JSON.stringify(["concrete", "framing", "electrical"]),
        grantEligibilityTags: JSON.stringify(["small business", "veteran", "minority-owned", "contractor"]),
        preferredCategories: JSON.stringify(["TOOLS_EQUIPMENT", "LOANS", "GRANTS", "VEHICLES_TRAILERS", "AUCTIONS"]),
        minimumEstimatedValue: 500,
        localRadiusMiles: 100,
        maxEffortLevel: "MEDIUM",
        isActive: true,
      },
    });
    await prisma.userProfile.updateMany({
      where: { id: { not: constructionProfile.id } },
      data: { isActive: false },
    });
  }

  const enrichedOpportunities = demoOpportunities.map((opp, i) => {
    if (i === 0 && sbaSource) return { ...opp, sourceId: sbaSource.id };
    if (i === 3 && govSource) return { ...opp, sourceId: govSource.id };
    return opp;
  });

  for (const opp of enrichedOpportunities) {
    await processOpportunity(opp, userId);
  }

  await prisma.importBatch.create({
    data: {
      filename: "demo-seed.json",
      itemCount: demoOpportunities.length,
      importMethod: "JSON_IMPORT",
      notes: "Initial demo seed data",
      sourceId: createdSources.find((s) => s.type === "MANUAL_IMPORT")?.id,
    },
  });

  if (govSource) {
    await prisma.savedSearch.create({
      data: {
        name: "GovDeals — Fleet Vehicles TX",
        url: "https://www.govdeals.com/index.cfm?fa=Main.AdvSearchResultsNew&searchPg=Classic&inv_num=&category=00&kwords=&state=TX",
        reminderNotes: "Check every Monday for new fleet listings",
        notes: "Saved search for Texas government surplus vehicles",
        sourceId: govSource.id,
      },
    });
  }

  await prisma.importDraft.create({
    data: {
      userId,
      title: "Pending Review — Local Tool Supplier Clearance",
      category: "TOOLS_EQUIPMENT",
      summary: "Imported via newsletter paste. 30% off contractor-grade tools while supplies last.",
      estimatedValue: 500,
      effortLevel: "LOW",
      sourceUrl: "https://example-tools.com/clearance",
      locationLimits: "Online — ships nationwide",
      eligibility: "While supplies last",
      normalizedTitle: "pending review local tool supplier clearance",
      normalizedUrl: "https://example-tools.com/clearance",
      importMethod: "NEWSLETTER_PASTE",
      importStatus: "NEEDS_REVIEW",
      rawPayload: JSON.stringify({ source: "demo-newsletter" }),
    },
  });

  console.log(`Seeded ${demoOpportunities.length} opportunities, ${createdSources.length} sources, 5 profiles, 1 saved search, 1 review draft.`);

  await prisma.intelligenceSettings.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
  await prisma.learnedPreferences.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
  await prisma.automationSettings.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  await seedSourceIntelligenceForExisting();
  await refreshAllSourceMetrics();
  await seedWealthFromExistingData();
  await seedMarketplaceListings();
  await seedFundingProjects();
  await seedVaultData();
  await seedDiscoveryData();
  await seedPlannerProjects();
  await seedOinData();
  await seedEccData();
  await seedConnectorHub(userId);
  await seedRadarData();
  await seedVeeData();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
