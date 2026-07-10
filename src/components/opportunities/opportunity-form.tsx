"use client";

import { useState } from "react";
import { createOpportunityAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORIES, CATEGORY_LABELS, EFFORT_LEVELS, EFFORT_LABELS } from "@/lib/constants";
import type { Source } from "@/generated/prisma/client";

interface OpportunityFormProps {
  sources: Source[];
}

export function OpportunityForm({ sources }: OpportunityFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const result = await createOpportunityAction(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-md border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic Info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input id="title" name="title" required placeholder="e.g. SBA Microloan Program" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select id="category" name="category" required defaultValue="GRANTS">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="effortLevel">Effort Level *</Label>
              <Select id="effortLevel" name="effortLevel" required defaultValue="MEDIUM">
                {EFFORT_LEVELS.map((e) => (
                  <option key={e} value={e}>
                    {EFFORT_LABELS[e]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="summary">Summary *</Label>
            <Textarea id="summary" name="summary" required rows={3} placeholder="What is this opportunity?" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="estimatedValue">Estimated Value ($) *</Label>
              <Input id="estimatedValue" name="estimatedValue" type="number" min="0" required defaultValue="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deadline">Deadline</Label>
              <Input id="deadline" name="deadline" type="date" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sourceUrl">Source URL</Label>
            <Input id="sourceUrl" name="sourceUrl" type="url" placeholder="https://..." />
          </div>
          {sources.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="sourceId">Tracked Source</Label>
              <Select id="sourceId" name="sourceId" defaultValue="">
                <option value="">None</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Eligibility & Location</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="locationLimits">Location Limits</Label>
            <Input id="locationLimits" name="locationLimits" placeholder="e.g. Nationwide, Austin TX only" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="eligibility">Eligibility Requirements</Label>
            <Textarea id="eligibility" name="eligibility" rows={2} placeholder="Who qualifies?" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="recommendedAction">Recommended Action</Label>
            <Textarea id="recommendedAction" name="recommendedAction" rows={2} placeholder="What should the user do?" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scoring Factors (1-10 scale)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="competitionLevel">Competition Level</Label>
            <Input id="competitionLevel" name="competitionLevel" type="number" min="1" max="10" defaultValue="5" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="paperworkBurden">Paperwork Burden</Label>
            <Input id="paperworkBurden" name="paperworkBurden" type="number" min="1" max="10" defaultValue="5" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contractBurden">Contract Burden</Label>
            <Input id="contractBurden" name="contractBurden" type="number" min="1" max="10" defaultValue="3" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scamRisk">Scam Risk</Label>
            <Input id="scamRisk" name="scamRisk" type="number" min="1" max="10" defaultValue="2" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="upfrontCost">Upfront Cost ($)</Label>
            <Input id="upfrontCost" name="upfrontCost" type="number" min="0" defaultValue="0" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="repeatability">Repeatability</Label>
            <Input id="repeatability" name="repeatability" type="number" min="1" max="10" defaultValue="5" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Risk Indicators</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {[
            ["isOfficialSource", "Official Source", true],
            ["hasVerifiedOrg", "Verified Organization", true],
            ["requiresUpfrontFee", "Requires Upfront Fee", false],
            ["hasVagueTerms", "Vague Terms", false],
            ["requiresSensitiveInfo", "Asks Sensitive Info Early", false],
            ["hasHiddenSubscription", "Hidden Subscription", false],
            ["hasLongContract", "Long Contract", false],
            ["requiresPersonalGuarantee", "Personal Guarantee", false],
            ["predatoryApr", "Predatory APR", false],
            ["fakeGrantLanguage", "Fake Grant Language", false],
          ].map(([name, label, defaultChecked]) => (
            <label key={name as string} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name={name as string}
                value="true"
                defaultChecked={defaultChecked as boolean}
                className="rounded border-border"
              />
              {label as string}
            </label>
          ))}
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Scoring..." : "Add & Score Opportunity"}
      </Button>
    </form>
  );
}
