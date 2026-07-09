"use client";

import { useState } from "react";
import { saveProfileAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EFFORT_LEVELS, EFFORT_LABELS } from "@/lib/constants";

interface ProfileFormProps {
  initial?: {
    location: string;
    businessType: string;
    industry: string;
    incomeRange?: string;
    creditComfort: string;
    willingnessForms: string;
    businessStage: string;
    equipmentNeeds: string;
    vehicleNeeds: string;
    homePropertyGoals: string;
    constructionInterests: string;
    grantEligibilityTags: string;
    maxEffortLevel: string;
  };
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
      setMessage("Profile saved. Opportunity scores will update on next add.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {message && (
        <div className="rounded-md border border-primary/50 bg-primary/10 px-4 py-2 text-sm text-primary">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Location & Business</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="location">Location *</Label>
            <Input id="location" name="location" required defaultValue={initial?.location} placeholder="City, State" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="businessType">Business Type</Label>
              <Input id="businessType" name="businessType" defaultValue={initial?.businessType} placeholder="e.g. General Contractor" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Input id="industry" name="industry" defaultValue={initial?.industry} placeholder="e.g. Construction" />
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferences & Comfort</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="creditComfort">Credit Comfort</Label>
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Interests & Needs</CardTitle>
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
            <Label htmlFor="constructionInterests">Construction Interests (comma-separated)</Label>
            <Input id="constructionInterests" name="constructionInterests" defaultValue={initial?.constructionInterests} placeholder="concrete, framing" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="grantEligibilityTags">Grant Eligibility Tags (comma-separated)</Label>
            <Input id="grantEligibilityTags" name="grantEligibilityTags" defaultValue={initial?.grantEligibilityTags} placeholder="small business, veteran" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="homePropertyGoals">Home/Property Goals</Label>
            <Textarea id="homePropertyGoals" name="homePropertyGoals" defaultValue={initial?.homePropertyGoals} rows={2} />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}
