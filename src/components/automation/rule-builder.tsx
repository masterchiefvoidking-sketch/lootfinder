"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  toggleAutomationRuleAction,
  deleteAutomationRuleAction,
  createAutomationRuleAction,
} from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AutomationRuleDef } from "@/lib/automation";
import { Zap } from "lucide-react";

const TRIGGERS = [
  "SCORE_ABOVE", "SCORE_BELOW", "DEADLINE_WITHIN_DAYS", "SCAM_RISK_HIGH",
  "CATEGORY_MATCH", "EFFORT_ABOVE_TOLERANCE", "SOURCE_TRUST_LOW", "LEGENDARY_LOOT",
];
const ACTIONS = [
  "ADD_WATCHLIST", "MARK_URGENT", "ARCHIVE", "LOWER_PRIORITY",
  "REQUIRE_REVIEW", "CREATE_REMINDER", "NOTIFY", "ADD_TAG",
];

export function RuleBuilder({ rules }: { rules: AutomationRuleDef[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("SCORE_ABOVE");
  const [triggerValue, setTriggerValue] = useState("85");
  const [action, setAction] = useState("NOTIFY");

  async function create() {
    if (!name.trim()) return;
    await createAutomationRuleAction({ name, trigger, triggerValue, action });
    setName("");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            Create Rule
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            placeholder="Rule name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <select className="rounded-md border border-border bg-background px-3 py-2 text-sm" value={trigger} onChange={(e) => setTrigger(e.target.value)}>
              {TRIGGERS.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
            </select>
            <input className="rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Trigger value" value={triggerValue} onChange={(e) => setTriggerValue(e.target.value)} />
          </div>
          <select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={action} onChange={(e) => setAction(e.target.value)}>
            {ACTIONS.map((a) => <option key={a} value={a}>{a.replace(/_/g, " ")}</option>)}
          </select>
          <Button size="sm" onClick={create}>Add Rule</Button>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {rules.map((rule) => (
          <Card key={rule.id}>
            <CardContent className="pt-4 flex items-start justify-between gap-3">
              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{rule.name}</span>
                  <Badge variant={rule.isActive ? "default" : "secondary"}>
                    {rule.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <p className="text-muted-foreground">{rule.description || `${rule.trigger} → ${rule.action}`}</p>
                <p className="text-xs text-muted-foreground">
                  When {rule.trigger.replace(/_/g, " ").toLowerCase()} ({rule.triggerValue || "—"})
                  → {rule.action.replace(/_/g, " ").toLowerCase()}
                </p>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button size="sm" variant="outline" onClick={() => toggleAutomationRuleAction(rule.id, !rule.isActive).then(() => router.refresh())}>
                  {rule.isActive ? "Disable" : "Enable"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => deleteAutomationRuleAction(rule.id).then(() => router.refresh())}>
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
