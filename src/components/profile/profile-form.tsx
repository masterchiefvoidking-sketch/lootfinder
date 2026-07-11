"use client";

import { useState } from "react";
import { saveProfileAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORY_LABELS, EFFORT_LEVELS, EFFORT_LABELS, PROFILE_TYPE_LABELS } from "@/lib/constants";

export interface ProfileFormInitial {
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
  incomeRange?: string;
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
}

interface ProfileFormProps {
  initial?: ProfileFormInitial;
}

export function ProfileForm({ initial }: ProfileFormProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const formData = new FormData(e.currentTarget);
    const result = await saveProfileAction(formData);
    if (result?.error) {
      setMessage(result.error);
    } else {
      setMessage("Profile saved. Dashboard matches will update.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {initial?.id && <input type="hidden" name="profileId" value={initial.id} />}

      {message && (
        <div className="rounded-md border border-primary/50 bg-primary/10 px-4 py-2 text-sm text-primary">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile Identity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={initial?.name} placeholder="My Construction Profile" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profileType">Profile Type</Label>
              <Select id="profileType" name="profileType" defaultValue={initial?.profileType ?? "PERSONAL"}>
                {Object.entries(PROFILE_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Location *</Label>
            <Input id="location" name="location" required defaultValue={initial?.location} placeholder="City, State" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="localRadiusMiles">Local Radius (miles)</Label>
            <Input
              id="localRadiusMiles"
              name="localRadiusMiles"
              type="number"
              min={0}
              max={500}
              defaultValue={initial?.localRadiusMiles ?? 50}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Business & Industry</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="businessType">Business Type</Label>
              <Input id="businessType" name="businessType" defaultValue={initial?.businessType} placeholder="General Contractor" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Input id="industry" name="industry" defaultValue={initial?.industry} placeholder="Construction" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="businessStage">Business Stage</Label>
              <Select id="businessStage" name="businessStage" defaultValue={initial?.businessStage ?? "STARTUP"}>
                <option value="IDEA">Idea</option>
                <option value="STARTUP">Startup</option>
                <option value="GROWING">Growing</option>
                <option value="ESTABLISHED">Established</option>
                <option value="SOLO">Solo</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="incomeRange">Income Range</Label>
              <Select id="incomeRange" name="incomeRange" defaultValue={initial?.incomeRange ?? ""}>
                <option value="">Prefer not to say</option>
                <option value="UNDER_50K">Under $50K</option>
                <option value="RANGE_50K_100K">$50K - $100K</option>
                <option value="RANGE_100K_250K">$100K - $250K</option>
                <option value="OVER_250K">Over $250K</option>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="personalInterests">Personal Interests (comma-separated)</Label>
            <Input id="personalInterests" name="personalInterests" defaultValue={initial?.personalInterests} placeholder="solar, EV charging" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="businessInterests">Business Interests (comma-separated)</Label>
            <Input id="businessInterests" name="businessInterests" defaultValue={initial?.businessInterests} placeholder="commercial construction, government contracts" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contractor Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Used for business wealth matching — trades, licenses, and service area feed opportunity scoring only.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="trades">Trades (comma-separated)</Label>
              <Input id="trades" name="trades" defaultValue={initial?.trades} placeholder="roofing, siding, hvac" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="licenses">Licenses (comma-separated)</Label>
              <Input id="licenses" name="licenses" defaultValue={initial?.licenses} placeholder="GC-12345, HVAC certified" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="statesServed">States Served (comma-separated)</Label>
              <Input id="statesServed" name="statesServed" defaultValue={initial?.statesServed} placeholder="TX, OK, LA" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="naicsCodes">NAICS Codes (comma-separated)</Label>
              <Input id="naicsCodes" name="naicsCodes" defaultValue={initial?.naicsCodes} placeholder="236220, 238160" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="certifications">Business Certifications (comma-separated)</Label>
            <Input id="certifications" name="certifications" defaultValue={initial?.certifications} placeholder="MBE, WBE, OSHA 30" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="employeeCount">Employee Count</Label>
              <Input id="employeeCount" name="employeeCount" type="number" min={0} defaultValue={initial?.employeeCount ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fleetSize">Fleet Size</Label>
              <Input id="fleetSize" name="fleetSize" type="number" min={0} defaultValue={initial?.fleetSize ?? 0} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="targetProjectSizeMin">Min Project Size ($)</Label>
              <Input id="targetProjectSizeMin" name="targetProjectSizeMin" type="number" min={0} defaultValue={initial?.targetProjectSizeMin ?? ""} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="targetProjectSizeMax">Max Project Size ($)</Label>
            <Input id="targetProjectSizeMax" name="targetProjectSizeMax" type="number" min={0} defaultValue={initial?.targetProjectSizeMax ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="preferredManufacturers">Preferred Manufacturers (comma-separated)</Label>
            <Input id="preferredManufacturers" name="preferredManufacturers" defaultValue={initial?.preferredManufacturers} placeholder="GAF, Owens Corning" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="preferredSuppliers">Preferred Suppliers (comma-separated)</Label>
            <Input id="preferredSuppliers" name="preferredSuppliers" defaultValue={initial?.preferredSuppliers} placeholder="Home Depot Pro, ABC Supply" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Needs & Goals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="equipmentNeeds">Equipment Needs (comma-separated)</Label>
            <Input id="equipmentNeeds" name="equipmentNeeds" defaultValue={initial?.equipmentNeeds} placeholder="excavator, skid steer" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vehicleNeeds">Vehicle Needs (comma-separated)</Label>
            <Input id="vehicleNeeds" name="vehicleNeeds" defaultValue={initial?.vehicleNeeds} placeholder="trailer, work truck" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="propertyGoals">Property Goals</Label>
            <Textarea id="propertyGoals" name="propertyGoals" defaultValue={initial?.propertyGoals} rows={2} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="homePropertyGoals">Additional Property Notes</Label>
            <Textarea id="homePropertyGoals" name="homePropertyGoals" defaultValue={initial?.homePropertyGoals} rows={2} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="homeImprovementNeeds">Home Improvement Needs (comma-separated)</Label>
            <Input id="homeImprovementNeeds" name="homeImprovementNeeds" defaultValue={initial?.homeImprovementNeeds} placeholder="HVAC, insulation, heat pump" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="constructionInterests">Construction Interests (comma-separated)</Label>
            <Input id="constructionInterests" name="constructionInterests" defaultValue={initial?.constructionInterests} placeholder="concrete, framing" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="grantEligibilityTags">Grant Eligibility Tags (comma-separated)</Label>
            <Input id="grantEligibilityTags" name="grantEligibilityTags" defaultValue={initial?.grantEligibilityTags} placeholder="small business, veteran" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Comfort & Tolerance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="creditComfort">Loan Comfort Level</Label>
              <Select id="creditComfort" name="creditComfort" defaultValue={initial?.creditComfort ?? "MODERATE"}>
                <option value="AVOID_DEBT">Avoid Debt</option>
                <option value="LOW">Low</option>
                <option value="MODERATE">Moderate</option>
                <option value="COMFORTABLE">Comfortable</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="willingnessForms">Form-Filling Willingness</Label>
              <Select id="willingnessForms" name="willingnessForms" defaultValue={initial?.willingnessForms ?? "MEDIUM"}>
                {EFFORT_LEVELS.map((e) => (
                  <option key={e} value={e}>
                    {EFFORT_LABELS[e]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="maxPaperworkTolerance">Max Paperwork Tolerance</Label>
              <Select id="maxPaperworkTolerance" name="maxPaperworkTolerance" defaultValue={initial?.maxPaperworkTolerance ?? "MEDIUM"}>
                {EFFORT_LEVELS.map((e) => (
                  <option key={e} value={e}>
                    {EFFORT_LABELS[e]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxContractTolerance">Max Contract Tolerance</Label>
              <Select id="maxContractTolerance" name="maxContractTolerance" defaultValue={initial?.maxContractTolerance ?? "MEDIUM"}>
                {EFFORT_LEVELS.map((e) => (
                  <option key={e} value={e}>
                    {EFFORT_LABELS[e]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="preferredEffortLevel">Preferred Effort Level</Label>
              <Select id="preferredEffortLevel" name="preferredEffortLevel" defaultValue={initial?.preferredEffortLevel ?? "MEDIUM"}>
                {EFFORT_LEVELS.map((e) => (
                  <option key={e} value={e}>
                    {EFFORT_LABELS[e]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxEffortLevel">Maximum Effort Level</Label>
              <Select id="maxEffortLevel" name="maxEffortLevel" defaultValue={initial?.maxEffortLevel ?? "MEDIUM"}>
                {EFFORT_LEVELS.map((e) => (
                  <option key={e} value={e}>
                    {EFFORT_LABELS[e]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="minimumEstimatedValue">Minimum Estimated Value ($)</Label>
            <Input
              id="minimumEstimatedValue"
              name="minimumEstimatedValue"
              type="number"
              min={0}
              defaultValue={initial?.minimumEstimatedValue ?? 0}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Opportunity Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="preferredCategories">Preferred Categories (comma-separated keys)</Label>
            <Input
              id="preferredCategories"
              name="preferredCategories"
              defaultValue={initial?.preferredCategories}
              placeholder="GRANTS, LOANS, REBATES"
            />
            <p className="text-xs text-muted-foreground">
              Options: {Object.keys(CATEGORY_LABELS).join(", ")}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="excludedCategories">Excluded Categories (comma-separated keys)</Label>
            <Input
              id="excludedCategories"
              name="excludedCategories"
              defaultValue={initial?.excludedCategories}
              placeholder="AUCTIONS, LIQUIDATION"
            />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}
